/**
 * Concept 1, "Long shadows": the low sun does the drawing.
 *
 * Side-on, the herd is silhouettes in lit dust against the sun. From straight above, each animal
 * is a small hide and a long shadow, and the shadow is its whole side view: horns, legs, the
 * walk. The rise in 1.7 is those silhouettes lying down to become the shadows.
 *
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/long-shadows/still.ts hero topics/cattle-drive/concepts/long-shadows/1.1-hero.png
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/long-shadows/still.ts herd topics/cattle-drive/concepts/long-shadows/overhead-herd.png
 */
import { TAU, clamp, layer, lerp, prng, type Ctx } from '../../../../src/engine/draw';
import { caption, grain, herdAlong, horseTopBody, horseTopTail, riderSide, steerSide, steerSideRim, steerTopBody, steerTopHead, type Animal } from '../kit';

const SCRIM: [number, number, number] = [16, 7, 20];

function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number, squash = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.5, `rgba(${rgb},${a * 0.32})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;

// ------------------------------------------------------------------ 1.1, the hero frame

export function hero(c: Ctx) {
  const HZ = 532;
  const SUN: [number, number] = [1030, 492];
  // the sky
  const sky = c.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#140a24');
  sky.addColorStop(0.3, '#32133a');
  sky.addColorStop(0.58, '#7a2740');
  sky.addColorStop(0.8, '#cf5a31');
  sky.addColorStop(0.94, '#f6943c');
  sky.addColorStop(1, '#ffb65c');
  c.fillStyle = sky;
  c.fillRect(0, 0, 1600, HZ);
  c.globalCompositeOperation = 'lighter';
  glow(c, SUN[0], SUN[1], 900, '255,150,70', 0.5);
  glow(c, SUN[0], SUN[1], 420, '255,200,110', 0.55);
  c.globalCompositeOperation = 'source-over';
  // the sun
  const disc = c.createRadialGradient(SUN[0], SUN[1], 0, SUN[0], SUN[1], 132);
  disc.addColorStop(0, '#fffbe6');
  disc.addColorStop(0.7, '#fff0c0');
  disc.addColorStop(0.96, '#ffdf96');
  disc.addColorStop(1, 'rgba(255,214,140,0)');
  c.fillStyle = disc;
  c.beginPath();
  c.arc(SUN[0], SUN[1], 132, 0, TAU);
  c.fill();
  // thin bars of cloud across it
  for (const [y, x0, x1, a] of [
    [438, 640, 1330, 0.5],
    [464, 820, 1500, 0.34],
    [404, 930, 1250, 0.3],
    [378, 420, 900, 0.16],
  ] as const) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(92,28,52,0)');
    g.addColorStop(0.3, `rgba(110,34,50,${a})`);
    g.addColorStop(0.7, `rgba(110,34,50,${a})`);
    g.addColorStop(1, 'rgba(92,28,52,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse((x0 + x1) / 2, y, (x1 - x0) / 2, 3.2, 0, 0, TAU);
    c.fill();
  }
  // the plain
  const land = c.createLinearGradient(0, HZ, 0, 900);
  land.addColorStop(0, '#8a3328');
  land.addColorStop(0.1, '#5f2129');
  land.addColorStop(0.42, '#2c1020');
  land.addColorStop(1, '#0d0613');
  c.fillStyle = land;
  c.fillRect(0, HZ, 1600, 900 - HZ);
  c.globalCompositeOperation = 'lighter';
  glow(c, SUN[0], HZ + 4, 620, '255,140,60', 0.6, 0.1); // the sun lying on the ground
  glow(c, SUN[0], HZ + 40, 820, '230,96,52', 0.42, 0.3);
  glow(c, SUN[0] - 380, HZ + 60, 700, '200,80,56', 0.2, 0.3);
  c.globalCompositeOperation = 'source-over';

  // the herd, far rows first; each row is veiled by the dust in front of it
  const rand = prng(41);
  const DUST = [255, 150, 78];
  const DARK = [26, 9, 24];
  const rows = [
    { y: HZ + 2, s: 0.2, n: 104, x0: 330, x1: 1360, fade: 0.7 },
    { y: HZ + 9, s: 0.28, n: 76, x0: 300, x1: 1385, fade: 0.56 },
    { y: HZ + 20, s: 0.38, n: 56, x0: 270, x1: 1405, fade: 0.42 },
    { y: HZ + 37, s: 0.52, n: 40, x0: 240, x1: 1425, fade: 0.28 },
    { y: HZ + 62, s: 0.7, n: 27, x0: 215, x1: 1440, fade: 0.15 },
    { y: HZ + 97, s: 0.93, n: 18, x0: 190, x1: 1450, fade: 0.05 },
    { y: HZ + 142, s: 1.2, n: 11, x0: 215, x1: 1410, fade: 0 },
  ];
  const riders: Record<number, number[]> = { 1: [1440], 4: [112], 5: [1520] };
  rows.forEach((row, ri) => {
    const colour = mix(DARK, DUST, row.fade);
    const stand: { x: number; rider: boolean }[] = [];
    for (let i = 0; i < row.n; i++) {
      const t = (i + 0.5 + (rand() - 0.5) * 0.9) / row.n;
      stand.push({ x: lerp(row.x0, row.x1, t), rider: false });
    }
    for (const x of riders[ri] ?? []) stand.push({ x, rider: true });
    stand.sort((a, b) => a.x - b.x);
    for (const st of stand) {
      const y = row.y + (rand() - 0.5) * 7 * row.s;
      const s = row.s * (0.9 + rand() * 0.2);
      const pose = { phase: rand(), head: rand() < 0.16 ? 0.5 + rand() * 0.5 : rand() * 0.18, horn: 0.85 + rand() * 0.4, stride: 0.9 };
      const near = clamp(1 - Math.abs(st.x - SUN[0]) / 620);
      // the shadow it throws towards us
      c.save();
      c.translate(st.x, y);
      c.transform(s, 0, ((st.x - SUN[0]) / 700) * s, -s * 0.62, 0, 0);
      c.fillStyle = `rgba(14,5,16,${0.4 * (1 - row.fade)})`;
      if (st.rider) riderSide(c, pose);
      else steerSide(c, pose);
      c.restore();
      c.save();
      c.translate(st.x, y);
      c.scale(s, s);
      c.fillStyle = colour;
      if (st.rider) riderSide(c, pose);
      else {
        steerSide(c, pose);
        // what the sun catches: the horns always, the back when the sun is close behind
        c.lineCap = 'round';
        c.strokeStyle = `rgba(255,226,170,${(0.3 + 0.7 * near) * (1 - row.fade * 0.6)})`;
        c.lineWidth = 1.5 / Math.sqrt(s);
        steerSideRim(c, pose, { back: false });
        c.strokeStyle = `rgba(255,190,110,${near * 0.75 * (1 - row.fade)})`;
        c.lineWidth = 1.1 / Math.sqrt(s);
        steerSideRim(c, pose, { horns: false });
      }
      c.restore();
    }
    // dust between this row and the next
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const x = lerp(row.x0 - 120, row.x1 + 160, rand());
      const near = clamp(1 - Math.abs(x - SUN[0]) / 800);
      glow(c, x, row.y - 4 * row.s - rand() * 30 * row.s, (90 + rand() * 150) * (0.5 + row.s * 0.6), '255,140,70', (0.03 + 0.085 * near) * (1.1 - ri * 0.14), 0.42);
    }
    c.globalCompositeOperation = 'source-over';
  });

  // dust hanging in the air: specks that catch the light
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 150; i++) {
    const x = rand() * 1600;
    const y = 250 + rand() ** 0.7 * 420;
    const near = clamp(1 - Math.hypot(x - SUN[0], (y - SUN[1]) * 1.6) / 760);
    const r = 0.6 + rand() * 1.5;
    c.fillStyle = `rgba(255,214,150,${(0.1 + 0.6 * near) * rand()})`;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  glow(c, SUN[0], SUN[1], 250, '255,236,190', 0.3);
  c.globalCompositeOperation = 'source-over';
  // the frame closes in
  const vg = c.createRadialGradient(SUN[0] - 120, 470, 380, SUN[0] - 120, 470, 1150);
  vg.addColorStop(0, 'rgba(10,4,16,0)');
  vg.addColorStop(1, 'rgba(10,4,16,0.6)');
  c.fillStyle = vg;
  c.fillRect(0, 0, 1600, 900);
  caption(c, ['A dozen riders are about to walk 3,000 half-wild cattle north.'], SCRIM, '#fff1e2', 0.9);
  grain(c, 0.05);
}

// ------------------------------------------------------------------ the overhead herd

/** Texas longhorns came in every colour: reds, duns, brindles, creams, blacks, and patched. */
const HIDES = ['#7b351c', '#8f4322', '#4e2416', '#9a5226', '#d6b98c', '#2e1a16', '#a5562a', '#efe0c2', '#6a2c1a', '#3d2018', '#84391d', '#b98350'];
const BONE = '#fff1d2';

/** Where the sun is not: the way every shadow falls, and how long. */
const AWAY = 0.2; // radians: east, a little south
const STRETCH = 2.5;

function shadowOf(c: Ctx, x: number, y: number, a: number, s: number, draw: () => void) {
  c.save();
  // the side view stood on the ground: its length runs along the heading, its height along the light
  c.transform(Math.cos(a) * s, Math.sin(a) * s, -Math.cos(AWAY) * s * STRETCH, -Math.sin(AWAY) * s * STRETCH, x, y);
  draw();
  c.restore();
}

function hide(c: Ctx, an: Animal, s: number, lit: number) {
  const pose = { phase: an.phase, turn: (an.r3 - 0.5) * 0.3, horn: 0.85 + an.r2 * 0.35, stride: 1 };
  c.save();
  c.translate(an.x, an.y);
  c.rotate(an.a);
  c.scale(s, s);
  const base = HIDES[Math.floor(an.r1 * HIDES.length)];
  c.fillStyle = base;
  steerTopHead(c, pose, BONE);
  c.fillStyle = base;
  steerTopBody(c, pose);
  c.fill();
  c.save();
  c.clip();
  // patches
  if (an.r2 > 0.55) {
    const rp = prng(Math.floor(an.r3 * 1e6));
    c.fillStyle = an.r1 > 0.7 ? '#7b3a1f' : '#f1e4cb';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(-36 + rp() * 60, (rp() - 0.5) * 30, 5 + rp() * 12, 4 + rp() * 8, rp() * 3, 0, TAU);
      c.fill();
    }
  }
  // the sun on its near side, its own shade on the far one
  const lx = Math.cos(Math.PI + AWAY - an.a);
  const ly = Math.sin(Math.PI + AWAY - an.a);
  const g = c.createLinearGradient(lx * 20, ly * 20, -lx * 20, -ly * 20);
  g.addColorStop(0, `rgba(255,214,150,${0.34 + lit * 0.56})`);
  g.addColorStop(0.42, `rgba(255,200,130,${lit * 0.6})`);
  g.addColorStop(1, `rgba(40,10,40,${0.55 * (1 - lit)})`);
  c.fillStyle = g;
  c.fillRect(-60, -40, 120, 80);
  c.restore();
  c.restore();
}

function mounted(c: Ctx, x: number, y: number, a: number, s: number, phase: number, coat: string) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  const pose = { phase, stride: 1 };
  c.fillStyle = coat;
  horseTopTail(c, pose);
  c.fill();
  horseTopBody(c, pose);
  c.fill();
  c.save();
  c.clip();
  const lx = Math.cos(Math.PI + AWAY - a);
  const ly = Math.sin(Math.PI + AWAY - a);
  const g = c.createLinearGradient(lx * 16, ly * 16, -lx * 16, -ly * 16);
  g.addColorStop(0, 'rgba(255,214,150,0.5)');
  g.addColorStop(1, 'rgba(40,10,40,0.45)');
  c.fillStyle = g;
  c.fillRect(-70, -30, 140, 60);
  c.restore();
  // the rider: shoulders, then the hat
  c.fillStyle = '#3b2230';
  c.beginPath();
  c.ellipse(-3, 0, 8, 15, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#f3dcae';
  c.beginPath();
  c.arc(0, 0, 13, 0, TAU);
  c.fill();
  c.fillStyle = '#fff3d6';
  c.beginPath();
  c.ellipse(0.5, 0, 7, 6, 0, 0, TAU);
  c.fill();
  c.restore();
}

export function herd(c: Ctx) {
  const rand = prng(12);
  // the ground: grass in low sun, falling to dark at the edges of the frame
  const g0 = c.createLinearGradient(0, 300, 1600, 520);
  g0.addColorStop(0, '#e8b25c');
  g0.addColorStop(0.45, '#d08f44');
  g0.addColorStop(1, '#9c5a30');
  c.fillStyle = g0;
  c.fillRect(0, 0, 1600, 900);
  // broad mottle
  for (let i = 0; i < 70; i++) {
    const x = rand() * 1600;
    const y = rand() * 900;
    const r = 80 + rand() * 220;
    const light = rand() < 0.5;
    glow(c, x, y, r, light ? '255,206,120' : '110,40,30', light ? 0.07 : 0.09, 0.5 + rand() * 0.4);
  }
  // grass: short blades, each lit on one side and throwing a speck of shade
  c.lineCap = 'round';
  for (let i = 0; i < 9000; i++) {
    // tufts gather in drifts, as grass does
    const cx = rand() * 1600;
    const cy = rand() * 900;
    const n = 1 + Math.floor(rand() * 4);
    for (let j = 0; j < n; j++) {
      const x = cx + (rand() - 0.5) * 14;
      const y = cy + (rand() - 0.5) * 10;
      const l = 2 + rand() * 5;
      const a = AWAY + (rand() - 0.5) * 0.4;
      c.strokeStyle = `rgba(110,44,40,${0.05 + rand() * 0.1})`;
      c.lineWidth = 0.8 + rand() * 0.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
      c.fillStyle = `rgba(255,232,160,${0.06 + rand() * 0.12})`;
      c.fillRect(x - 1.2, y - 0.6, 1.5, 1.2);
    }
  }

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
  const fx = front.reduce((n, an) => n + an.x, 0) / front.length;
  const fy = front.reduce((n, an) => n + an.y, 0) / front.length;

  // riders: point either side of the leaders, swing and flank in pairs down the sides
  const riders: { x: number; y: number; a: number; phase: number; coat: string }[] = [];
  const beside = (u: number, side: number, out: number, coat: string) => {
    // find the herd's edge near u, then stand off it
    const near = animals.filter((an) => Math.abs(an.u - u) < 0.025);
    const mid = near.reduce((n, an) => [n[0] + an.x / near.length, n[1] + an.y / near.length, n[2] + an.a / near.length], [0, 0, 0]);
    const a = mid[2];
    riders.push({ x: mid[0] - Math.sin(a) * side * out, y: mid[1] + Math.cos(a) * side * out, a: a - side * 0.1, phase: rand(), coat });
  };
  beside(0.985, -1, 96, '#4a2a1c');
  beside(0.975, 1, 104, '#2b1a1a');
  beside(0.72, -1, 186, '#6a3a22');
  beside(0.7, 1, 196, '#3a2218');
  beside(0.44, -1, 196, '#2b1a1a');
  beside(0.46, 1, 204, '#5a301e');
  // (a rider who would stand under the words steps aside for the still)
  for (let i = riders.length - 1; i >= 0; i--) if (riders[i].y > 700) riders.splice(i, 1);

  // the trodden ground behind the herd, and its dust
  for (const an of animals) {
    if (rand() < 0.5) glow(c, an.x - Math.cos(an.a) * 30, an.y - Math.sin(an.a) * 30, 46, '255,214,150', 0.05 + (1 - an.u) * 0.05);
  }

  // every shadow, as one layer: where two overlap, the ground is no darker
  layer(c, 0.62, (g) => {
    g.fillStyle = '#3a1238';
    g.strokeStyle = '#3a1238';
    for (const an of animals) shadowOf(g, an.x, an.y, an.a, S, () => steerSide(g, { phase: an.phase, head: an.r3 * 0.25, horn: 0.85 + an.r2 * 0.35 }));
    for (const r of riders) shadowOf(g, r.x, r.y, r.a, S * 0.98, () => riderSide(g, { phase: r.phase }));
  });

  // the leaders are lit
  c.globalCompositeOperation = 'lighter';
  for (const an of front) glow(c, an.x, an.y, 58, '255,206,120', 0.42);
  for (const r of riders) glow(c, r.x, r.y, 46, '255,236,200', 0.3);
  c.globalCompositeOperation = 'source-over';

  // hides, south to north so nearer animals overlap farther ones consistently
  for (const an of [...animals].sort((p, q) => p.y - q.y)) hide(c, an, S, an.lead ? 0.9 : 0);
  for (const r of riders) mounted(c, r.x, r.y, r.a, S, r.phase, r.coat);
  // the leaders' light spills on their horns
  c.globalCompositeOperation = 'lighter';
  for (const an of front) glow(c, an.x + Math.cos(an.a) * 16, an.y + Math.sin(an.a) * 16, 26, '255,230,170', 0.28);
  c.globalCompositeOperation = 'source-over';

  // dust lifted by the body of the herd, drifting down-light
  c.globalCompositeOperation = 'lighter';
  for (const an of animals) {
    if (an.u > 0.62 || rand() < 0.45) continue;
    const d = 20 + rand() * 90;
    glow(c, an.x + Math.cos(AWAY) * d - Math.cos(an.a) * 24, an.y + Math.sin(AWAY) * d - Math.sin(an.a) * 24, 50 + rand() * 70, '255,206,140', 0.05 + (0.62 - an.u) * 0.1);
  }
  c.globalCompositeOperation = 'source-over';

  // the light: warm from the west, and the frame falls to dark around the herd
  c.globalCompositeOperation = 'lighter';
  const sun = c.createLinearGradient(0, 0, 700, 120);
  sun.addColorStop(0, 'rgba(255,190,100,0.2)');
  sun.addColorStop(1, 'rgba(255,190,100,0)');
  c.fillStyle = sun;
  c.fillRect(0, 0, 1600, 900);
  c.globalCompositeOperation = 'source-over';
  const vg = c.createRadialGradient(fx - 330, fy + 190, 330, fx - 330, fy + 190, 1180);
  vg.addColorStop(0, 'rgba(22,8,26,0)');
  vg.addColorStop(0.5, 'rgba(22,8,26,0.36)');
  vg.addColorStop(1, 'rgba(16,6,20,0.95)');
  c.fillStyle = vg;
  c.fillRect(0, 0, 1600, 900);
  caption(c, ['So the riders steer the leaders, hold the edges,', 'and let the herd walk itself.'], SCRIM);
  grain(c, 0.018);
}
