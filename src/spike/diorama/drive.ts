/**
 * Diorama range test: a cattle drive at dusk. A model landscape with a painted sky behind
 * it, a low sun, long shadows. The herd walks along the table's x axis (down and to the right);
 * the camera keeps pace, so the land slides by underneath.
 */
import { clamp, H, lerp, prng, rgba, seg, TAU, W, type Ctx } from '../canvas';
import { cowAt, DRIVE, duskAt, HERD, lanternAt, riderAt, RIDERS, starsAt, sunAt } from '../shots';
import type { Painter } from '../types';
import { ball, blend, box, cylinder, D, disc, fog, longShadow, pool, pt, tooth, type Iso, type Tones } from './kit';

const LEN = 380; // the herd, lead to tail, along x
const HALF = 78; // half its width, along y
const FAR = 214; // the land ends this far behind the herd (the painted sky starts there)
const LOOP = 1500; // the land repeats after this much travel

const C30 = Math.cos(Math.PI / 6);

/** Golden hour -> last light, for one colour. */
const ramp = (day: string, dusk: string, d: number) => blend(day, dusk, d);

interface Light {
  /** 0..1 dusk. */
  d: number;
  /** Shadow per unit of height (world units), and how dark it is. */
  dir: [number, number];
  shadow: string;
  /** What the low sun adds to tops. */
  warm: number;
}

/** A model's three tones under this light: a warm top, both visible sides in shade (the sun is behind). */
function lit(base: string, light: Light): Tones {
  const top = blend(base, '#FFDCA8', 0.34 * light.warm);
  return {
    top,
    left: blend(blend(base, D.shade, 0.3), '#3A2A86', 0.25 * light.d),
    right: blend(blend(base, D.shade, 0.5), '#2D2270', 0.3 * light.d),
  };
}

const COATS = ['#C56644', '#F1DFC6', '#6F4758', '#DDA262', '#4A3560', '#B9805E'];
const coatOf = (v: number) => COATS[v < 0.3 ? 0 : v < 0.48 ? 1 : v < 0.66 ? 2 : v < 0.8 ? 3 : v < 0.9 ? 4 : 5];

/** One steer: legs, a long body, a head carried low, and the horns that say "longhorn". */
function steer(c: Ctx, iso: Iso, x: number, y: number, stride: number, size: number, coat: string, light: Light) {
  const L = 17 * size;
  const Wd = 7.4 * size;
  const Hh = 7.6 * size;
  const leg = 4.8 * size;
  const a = stride * TAU;
  const bob = 0.5 * Math.sin(a * 2);
  const body = lit(coat, light);
  const dark = lit(blend(coat, '#2D2870', 0.55), light);
  // legs: diagonal pairs swing together
  const swing = (ph: number) => 2.3 * size * Math.sin(a + ph);
  const legAt = (lx: number, ly: number, ph: number) => box(c, iso, x + lx + swing(ph), y + ly, 0, 2.2 * size, 2.2 * size, leg + 1, dark);
  legAt(-L / 2 + 1.2, -Wd / 2 + 0.4, 0);
  legAt(L / 2 - 4.2, -Wd / 2 + 0.4, Math.PI);
  legAt(-L / 2 + 1.2, Wd / 2 - 2.6, Math.PI);
  legAt(L / 2 - 4.2, Wd / 2 - 2.6, 0);
  box(c, iso, x - L / 2, y - Wd / 2, leg + bob, L, Wd, Hh, body, 1.6);
  // head, nodding with the walk
  const nod = 0.7 * Math.sin(a * 2 + 1);
  const hx = x + L / 2 - 1.2;
  const hz = leg + bob + Hh * 0.3 + nod;
  box(c, iso, hx, y - Wd * 0.34, hz, 5.6 * size, Wd * 0.68, Hh * 0.66, body, 1.2);
  // horns: one pale bar, wider than the animal
  const horn = lit('#FFF3E2', light);
  box(c, iso, hx + 1.6 * size, y - Wd * 1.05, hz + Hh * 0.6, 1.3 * size, Wd * 2.1, 1.1 * size, horn);
  box(c, iso, hx + 1.6 * size, y - Wd * 1.05, hz + Hh * 0.6, 1.3 * size, 1.3 * size, 3 * size, horn);
  box(c, iso, hx + 1.6 * size, y + Wd * 1.05 - 1.3 * size, hz + Hh * 0.6, 1.3 * size, 1.3 * size, 3 * size, horn);
  // a pale muzzle, so the head reads as a head
  box(c, iso, hx + 4.4 * size, y - Wd * 0.24, hz, 1.6 * size, Wd * 0.48, Hh * 0.34, lit(blend(coat, '#FFF3E2', 0.6), light), 0.8);
}

/** Draw a model larger than life without moving where it stands. */
function scaled(iso: Iso, x: number, y: number, k: number): Iso {
  const [sx, sy] = pt(iso, x, y, 0);
  return { ox: sx, oy: sy, s: iso.s * k };
}
const STEER = 1.34;
const RIDER = 1.2;
/** The Diorama herd is smaller than the beat sheet's, so each animal can be read. */
const HEAD = 62;

/** A matte puff of dust: soft all the way round, no highlight. */
function puff(c: Ctx, x: number, y: number, r: number, color: string, a: number) {
  if (a <= 0.01) return;
  const g = c.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.62, rgba(color, a * 0.8));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

const SHIRTS = [D.coral, D.mint, '#A9C4FF'];
const HORSES = ['#5C3F5E', '#EAD9C0', '#8A5A4E'];

/** A rider: a horse, and on it a peg with a hat. The hat is the whole character. */
function rider(c: Ctx, iso: Iso, x: number, y: number, stride: number, look: number, light: Light) {
  const L = 20;
  const Wd = 6.8;
  const Hh = 8.4;
  const leg = 8.2;
  const a = stride * TAU;
  const bob = 0.7 * Math.sin(a * 2);
  const horse = lit(HORSES[look % 3], light);
  const dark = lit(blend(HORSES[look % 3], '#2D2870', 0.5), light);
  const swing = (ph: number) => 3 * Math.sin(a + ph);
  const legAt = (lx: number, ly: number, ph: number) => box(c, iso, x + lx + swing(ph), y + ly, 0, 2.2, 2.2, leg + 1, dark);
  legAt(-L / 2 + 1.4, -Wd / 2 + 0.3, 0);
  legAt(L / 2 - 4.6, -Wd / 2 + 0.3, Math.PI);
  legAt(-L / 2 + 1.4, Wd / 2 - 2.5, Math.PI);
  legAt(L / 2 - 4.6, Wd / 2 - 2.5, 0);
  // tail, body, neck, head
  box(c, iso, x - L / 2 - 1.6, y - 1.1, leg + bob + 1.5, 2, 2.2, Hh - 2.5, dark, 0.8);
  box(c, iso, x - L / 2, y - Wd / 2, leg + bob, L, Wd, Hh, horse, 1.6);
  box(c, iso, x + L / 2 - 4.4, y - 2.2, leg + bob + Hh - 1, 4.6, 4.4, 8.4, horse, 1.2);
  box(c, iso, x + L / 2 - 1.6, y - 2.1, leg + bob + Hh + 3.4, 7.4, 4.2, 4.2, horse, 1.2);
  // the rider: shirt, head, hat
  const rz = leg + bob + Hh;
  const rx = x - 1.5;
  cylinder(c, iso, rx, y, rz, 3, 8.2, SHIRTS[look % 3]);
  const [sx, sy] = pt(iso, rx, y, rz + 8.2 + 2.2);
  ball(c, sx, sy, 2.9 * iso.s, '#FFE3C8');
  const hat = look === 1 ? '#F7E7CC' : '#FFE9B8';
  disc(c, iso, rx, y, rz + 12.6, 6, blend(hat, D.shade, 0.22));
  disc(c, iso, rx, y, rz + 13.3, 6, hat);
  cylinder(c, iso, rx, y, rz + 13.3, 3, 3.2, hat);
}

/** The chuck wagon, out ahead of the herd, with a lantern on its seat. */
function wagon(c: Ctx, iso: Iso, x: number, y: number, t: number, light: Light) {
  const wood = lit('#8C5A52', light);
  const canvas = lit('#FFF3E2', light);
  const roll = t * 2.1;
  // the team: two mules
  for (const side of [-4.6, 1.2]) {
    const a = (t * DRIVE.stride * 1.1 + (side > 0 ? 0.5 : 0)) * TAU;
    const m = lit('#5C3F5E', light);
    for (const lx of [17, 26]) box(c, iso, x + lx + 1.6 * Math.sin(a + lx), y + side + 0.6, 0, 1.8, 1.8, 6, m);
    box(c, iso, x + 16, y + side, 5.4, 13, 3.6, 5.4, m, 1);
    box(c, iso, x + 27, y + side + 0.2, 8, 5, 3.2, 4.4, m, 1);
  }
  // wheels: discs on the near side, seen in the plane of the wagon's side
  const wheel = (wx: number) => {
    const [sx, sy] = pt(iso, x + wx, y + 6.4, 4.6);
    c.save();
    c.translate(sx, sy);
    c.transform(C30, 0.5, 0, 1, 0, 0);
    c.fillStyle = blend('#4A3560', '#2D2270', light.d * 0.4);
    c.beginPath();
    c.arc(0, 0, 4.6 * iso.s, 0, TAU);
    c.fill();
    c.strokeStyle = blend('#E9C9A0', '#8E7AB8', light.d * 0.6);
    c.lineWidth = 1.1 * iso.s;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const an = roll + (i * Math.PI) / 4;
      c.moveTo(-Math.cos(an) * 4 * iso.s, -Math.sin(an) * 4 * iso.s);
      c.lineTo(Math.cos(an) * 4 * iso.s, Math.sin(an) * 4 * iso.s);
    }
    c.stroke();
    c.restore();
  };
  box(c, iso, x - 12, y - 6, 4.2, 26, 12, 5.4, wood, 1);
  // the canvas cover, in three hoops
  box(c, iso, x - 11.5, y - 5.6, 9.6, 21, 11.2, 5.4, canvas, 3);
  box(c, iso, x - 11.5, y - 4.4, 15, 21, 8.8, 3.6, canvas, 3);
  box(c, iso, x - 11.5, y - 2.8, 18.6, 21, 5.6, 2, canvas, 2);
  wheel(-6.5);
  wheel(8.5);
  // the driver and the lantern
  cylinder(c, iso, x + 11.4, y - 1, 9.6, 2.6, 6.4, D.butter);
  const [dx, dy] = pt(iso, x + 11.4, y - 1, 9.6 + 6.4 + 2);
  ball(c, dx, dy, 2.5 * iso.s, '#FFE3C8');
  disc(c, iso, x + 11.4, y - 1, 9.6 + 9.8, 5, '#F7E7CC');
  box(c, iso, x + 12.6, y + 4.2, 9.6, 0.9, 0.9, 9, wood);
}

/** A bluff on the far edge of the land: three worn steps. */
function bluff(c: Ctx, iso: Iso, x: number, y: number, w: number, light: Light) {
  const rock = lit('#D67F5C', light);
  const cap = lit('#EFA36C', light);
  box(c, iso, x, y, 0, w, 60, 15, rock, 5);
  box(c, iso, x + w * 0.1, y + 7, 15, w * 0.76, 44, 14, rock, 5);
  box(c, iso, x + w * 0.24, y + 14, 29, w * 0.44, 28, 10, cap, 4);
}

function tree(c: Ctx, iso: Iso, x: number, y: number, size: number, light: Light) {
  cylinder(c, iso, x, y, 0, 1.6 * size, 9 * size, blend('#7A4B55', '#3A2A70', light.d * 0.5));
  const leaf = blend('#8FB968', '#5A5FA8', light.d * 0.75);
  for (const [dx, dy, dz, r] of [[0, 0, 13, 7.5], [-4, 2, 10, 5.4], [4, -2.5, 10.6, 5.6]]) {
    const [sx, sy] = pt(iso, x + dx * size, y + dy * size, dz * size);
    ball(c, sx, sy, r * size * iso.s, leaf);
  }
}

export const drive: Painter = (c, env) => {
  const t = env.t;
  const d = duskAt(t);
  const sun = sunAt(t);
  const lantern = lanternAt(t);
  const travel = t * DRIVE.speed * LEN;
  // a slow push in, so the frame is never still
  const s = lerp(1.5, 1.64, seg(t, 0, 16));
  const iso: Iso = { ox: lerp(770, 812, seg(t, 0, 16)), oy: lerp(318, 304, seg(t, 0, 16)), s };
  const up = clamp(sun * 0.6 + 0.4); // how much direct sun is left: 1 high, 0 once it has gone
  const light: Light = {
    d,
    dir: [-0.38, lerp(1.5, 3.4, 1 - up)],
    shadow: rgba(blend('#6B3FA0', '#2D2270', d), lerp(0.34, 0.1, 1 - up) + 0.1 * (1 - d)),
    warm: up,
  };

  // ---- the painted sky behind the model: bands of colour that follow the land's far edge
  const [ex, ey] = pt(iso, 0, -FAR, 0);
  const nx = 0.5;
  const ny = -C30; // "up" from the far edge, on the stage
  const sky = c.createLinearGradient(ex, ey, ex + nx * 620, ey + ny * 620);
  sky.addColorStop(0, ramp('#FFDFA6', '#F19A76', d));
  sky.addColorStop(0.16, ramp('#FFB98A', '#D8708A', d));
  sky.addColorStop(0.42, ramp('#E88BA0', '#7C4FA6', d));
  sky.addColorStop(0.72, ramp('#9C78D8', '#3D3492', d));
  sky.addColorStop(1, ramp('#6E6ADC', '#241E66', d));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  // stars: pinpricks in the painted sky
  const stars = starsAt(t);
  if (stars > 0.01) {
    const rand = prng(77);
    for (let i = 0; i < 70; i++) {
      const u = rand();
      const v = 0.3 + rand() * 0.7;
      const x = ex + (u * 2 - 0.6) * 760 * C30 + nx * v * 560;
      const y = ey + (u * 2 - 0.6) * 760 * 0.5 + ny * v * 560;
      const r = 1.2 + rand() * 1.5;
      c.fillStyle = rgba('#FFF3E2', stars * v * (0.5 + 0.5 * rand()));
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  }
  // the sun: a flat disc of paint, sinking behind the land
  {
    const [bx, by] = pt(iso, 150, -FAR, 0);
    const h = lerp(-30, 200, clamp(sun * 0.5 + 0.5));
    const sx = bx + nx * h + 44;
    const sy = by + ny * h + 16;
    pool(c, sx, sy, 300, 300, ramp('#FFE9B0', '#FF9A78', d), 0.55 * clamp(up + 0.25));
    const disc = c.createRadialGradient(sx, sy - 10, 6, sx, sy, 66);
    disc.addColorStop(0, ramp('#FFF6D2', '#FFD0A0', clamp(1 - up)));
    disc.addColorStop(0.7, ramp('#FFE08A', '#FF9A6C', clamp(1 - up)));
    disc.addColorStop(1, ramp('#FFC86A', '#FF7E5E', clamp(1 - up)));
    c.fillStyle = disc;
    c.beginPath();
    c.arc(sx, sy, 66, 0, TAU);
    c.fill();
  }

  // ---- the land
  const far0 = pt(iso, -1600, -FAR, 0);
  const far1 = pt(iso, 1600, -FAR, 0);
  c.beginPath();
  c.moveTo(far0[0], far0[1]);
  c.lineTo(far1[0], far1[1]);
  c.lineTo(far1[0], H + 400);
  c.lineTo(far0[0] - 600, H + 400);
  c.closePath();
  const land = c.createLinearGradient(ex, ey, ex - nx * 700, ey - ny * 700);
  land.addColorStop(0, ramp('#F6C183', '#C98A94', d));
  land.addColorStop(0.3, ramp('#EDB077', '#A8739A', d));
  land.addColorStop(1, ramp('#E09A6E', '#7E5C9E', d));
  c.fillStyle = land;
  c.fill();

  /** World x of something fixed to the land, as the land slides by. */
  const slide = (x0: number) => ((((x0 - travel) % LOOP) + LOOP * 1.5) % LOOP) - LOOP / 2;
  const groundTone = (hexDay: string, hexDusk: string, a: number) => rgba(ramp(hexDay, hexDusk, d), a);

  // broad patches of paler and darker ground
  {
    const rand = prng(301);
    for (let i = 0; i < 26; i++) {
      const [px, py] = pt(iso, slide(rand() * LOOP), -FAR + 30 + rand() * 520, 0);
      const r = 60 + rand() * 120;
      pool(c, px, py, r * 1.5 * s, r * 0.8 * s, i % 2 ? ramp('#FFDDA4', '#D6A0B4', d) : ramp('#C9805E', '#6C4E96', d), 0.2 + rand() * 0.14);
    }
  }
  // the creek the herd is coming up on: a ribbon that takes its colour from the sky
  {
    const cx = slide(330);
    const pts: [number, number][] = [];
    for (let y = -FAR - 4; y <= 520; y += 20) pts.push([cx + 26 * Math.sin(y * 0.016) + 12 * Math.sin(y * 0.041 + 1), y]);
    const ribbon = (w: number, fill: string) => {
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const [sx, sy] = pt(iso, x - w / 2, y, 0);
        if (i) c.lineTo(sx, sy);
        else c.moveTo(sx, sy);
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        const [sx, sy] = pt(iso, pts[i][0] + w / 2, pts[i][1], 0);
        c.lineTo(sx, sy);
      }
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };
    ribbon(30, groundTone('#C98A62', '#6A4C94', 0.55));
    ribbon(19, ramp('#BFD8FF', '#E79AA6', d * 0.85));
    ribbon(7, ramp('#F4F8FF', '#FFC9B0', d * 0.85));
  }
  // the trail: ground the herd has already walked over is paler and scuffed
  {
    const lead = LEN / 2 + 26;
    const band = (x0: number, x1: number, a: number) => {
      c.beginPath();
      const p = [pt(iso, x0, -HALF * 0.86, 0), pt(iso, x1, -HALF * 0.86, 0), pt(iso, x1, HALF * 0.86, 0), pt(iso, x0, HALF * 0.86, 0)];
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = groundTone('#FFE3B4', '#D9B0C4', a);
      c.fill();
    };
    band(-1700, lead - 60, 0.3);
    for (let i = 0; i < 6; i++) band(lead - 60 + i * 10, lead - 50 + i * 10, 0.3 * (1 - (i + 1) / 7));
    const rand = prng(88);
    for (let i = 0; i < 240; i++) {
      const x = slide(rand() * LOOP);
      const y = (rand() * 2 - 1) * HALF * 0.8;
      if (x > lead - 40) continue;
      const [sx, sy] = pt(iso, x, y, 0);
      c.fillStyle = groundTone('#B9744E', '#5C4490', 0.34);
      c.beginPath();
      c.ellipse(sx, sy, 2.2 * s, 1.1 * s, 0, 0, TAU);
      c.fill();
    }
  }

  // ---- everything that stands on the land, far to near
  type Item = { depth: number; shadow: () => void; draw: () => void };
  const items: Item[] = [];
  const shade = (x: number, y: number, w: number, dp: number, h: number) => longShadow(c, iso, x, y, 0, w, dp, h, light.dir, light.shadow);

  // grass and stones
  {
    const rand = prng(512);
    for (let i = 0; i < 230; i++) {
      const x = slide(rand() * LOOP);
      const y = -FAR + 16 + rand() * 520;
      const kind = rand();
      const size = 0.7 + rand() * 0.8;
      const onTrail = Math.abs(y) < HALF * 0.9 && x < LEN / 2;
      if (onTrail && kind < 0.86) continue; // trampled flat
      if (kind < 0.86) {
        const g1 = ramp('#A7BC62', '#6A70B0', d);
        const g2 = ramp('#C9CF74', '#8A84C4', d);
        items.push({
          depth: x + y,
          shadow: () => shade(x - 2.4 * size, y - 2.4 * size, 4.8 * size, 4.8 * size, 3.4 * size),
          draw: () => {
            for (const [dx, dy, r, col] of [[-2.2, 0.6, 2.6, g1], [1.6, -1, 3, g1], [0, 1.2, 2.2, g2]] as const) {
              const [sx, sy] = pt(iso, x + dx * size, y + dy * size, 1.6 * size);
              ball(c, sx, sy, r * size * s, col);
            }
          },
        });
      } else {
        const w = 5 + rand() * 7;
        const stone = lit(i % 2 ? '#C8907A' : '#B7A2C4', light);
        items.push({ depth: x + y + w, shadow: () => shade(x, y, w, w * 0.8, 3.4), draw: () => box(c, iso, x, y, 0, w, w * 0.8, 3.4, stone, 2) });
      }
    }
  }
  // trees
  {
    const rand = prng(64);
    for (let i = 0; i < 9; i++) {
      const x = slide(rand() * LOOP);
      const side = rand() < 0.5 ? -1 : 1;
      const y = side < 0 ? -FAR + 60 + rand() * 60 : HALF + 60 + rand() * 150;
      const size = 0.9 + rand() * 0.5;
      items.push({ depth: x + y, shadow: () => shade(x - 6 * size, y - 5 * size, 12 * size, 10 * size, 15 * size), draw: () => tree(c, iso, x, y, size, light) });
    }
  }
  // bluffs along the far edge
  {
    const rand = prng(9);
    for (let i = 0; i < 6; i++) {
      const x = slide(i * 250 + rand() * 70);
      const w = 110 + rand() * 70;
      const y = -FAR - 12 + rand() * 16;
      items.push({ depth: x + y - 400, shadow: () => shade(x + w * 0.08, y + 4, w * 0.8, 50, 26), draw: () => bluff(c, iso, x, y, w, light) });
    }
  }
  // the herd
  HERD.slice(0, HEAD).forEach((cow, i) => {
    const at = cowAt(i, t);
    const x = (at.along - 0.5) * LEN;
    const y = at.across * HALF;
    const k = cow.size * STEER;
    const L = 17 * k;
    items.push({
      depth: x + y,
      shadow: () => shade(x - L / 2, y - 3.7 * k, L + 4 * k, 7.4 * k, 11 * k),
      draw: () => steer(c, scaled(iso, x, y, STEER), 0, 0, at.stride, cow.size, coatOf(cow.coat), light),
    });
  });
  // the riders
  RIDERS.forEach((r, i) => {
    const at = riderAt(i, t);
    const x = (at.along - 0.5) * LEN;
    const y = at.across * HALF;
    items.push({
      depth: x + y,
      shadow: () => shade(x - 10 * RIDER, y - 3.4 * RIDER, 22 * RIDER, 6.8 * RIDER, 26 * RIDER),
      draw: () => rider(c, scaled(iso, x, y, RIDER), 0, 0, at.stride, r.look, light),
    });
  });
  // the wagon, out ahead
  const wx = LEN / 2 + 96;
  const wy = -HALF * 0.2;
  items.push({ depth: wx + wy, shadow: () => shade(wx - 15, wy - 8, 34, 16, 26), draw: () => wagon(c, scaled(iso, wx, wy, 1.3), 0, 0, t, light) });

  // every shadow first, as one layer, so shadows that overlap do not add up to black
  for (const it of items) it.shadow();

  // dust lying low on the ground behind the herd
  const dustTone = ramp('#FFE6C2', '#D9B4D6', d);
  {
    const rand = prng(404);
    for (let i = 0; i < 44; i++) {
      const life = 3.2 + rand() * 2.4;
      const u = ((t + rand() * life) % life) / life;
      const along = rand() * 0.8 - 0.06;
      const x = (along - 0.5) * LEN - u * (50 + rand() * 60);
      const y = (rand() * 2 - 1) * HALF * 0.9;
      const [sx, sy] = pt(iso, x, y, 0);
      const r = (16 + 38 * u) * s;
      pool(c, sx, sy, r * 1.3, r * 0.74, dustTone, 0.3 * Math.sin(Math.PI * u) ** 0.8 * (1 - along * 0.5));
    }
  }

  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.draw();

  // dust in the air: soft puffs that rise behind the herd and are left behind, thickest at the tail
  {
    const rand = prng(405);
    for (let i = 0; i < 46; i++) {
      const life = 3 + rand() * 2.6;
      const u = ((t + rand() * life) % life) / life;
      const along = rand() ** 1.6 * 0.72 - 0.08;
      const x = (along - 0.5) * LEN - u * (60 + rand() * 80);
      const y = (rand() * 2 - 1) * HALF * (0.5 + 0.4 * rand());
      const [sx, sy] = pt(iso, x, y, 5 + 26 * u);
      const r = (5 + 15 * u) * s;
      const a = 0.4 * Math.sin(Math.PI * u) * (1 - Math.max(0, along) * 0.6);
      if (a <= 0.01) continue;
      puff(c, sx, sy, r * 1.25, dustTone, a * 1.5);
    }
  }

  // ---- last light: the whole model cools, and the lantern is what is left
  if (d > 0.01) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = rgba('#7C68D8', 0.5 * d ** 1.3);
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (lantern > 0.01) {
    const [lx, ly] = pt(iso, wx + 17, wy + 6, 0);
    pool(c, lx, ly + 4, 150 * s * lantern, 84 * s * lantern, '#FFD79A', 0.5 * lantern);
    const [bx, by] = pt(iso, wx + 17, wy + 6, 25);
    pool(c, bx, by, 26 * s, 26 * s, '#FFE9B8', 0.75 * lantern);
    ball(c, bx, by, 2.6 * s, blend('#FFD063', '#FFF6D8', lantern));
  }

  fog(c, 548, 690, ramp('#6A62D6', '#4A3FA8', d));
  tooth(c, env);
};
