/**
 * 5.1: Abilene. The film's first picture again, months later: the herd walking past side-on
 * against a low sun. But the horizon is no longer empty. Under the sun stand the shapes of a
 * town: false fronts, a windmill, a water tank, the smoke of an engine, and a line of telegraph
 * poles going off east along the track. The camera goes with the herd and lifts a very little,
 * as someone stands in the stirrups to see.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze } from '../../../../src/engine/house';
import { lens, see, type Cam, type Lens } from '../../herd/camera';
import { along, edgeAt, placeAll, rider, strungOut, trailThrough, type Herd, type Placed } from '../../herd/herd';
import { dustOf, finish, paintHerd } from '../../herd/render';
import { PACE } from '../ch1/s11';
import { TRAIL_SUN } from '../ch1/s17';
import { calm, word } from '../ch2/drive';
import { STACK_AT, skyline } from './town';
import { T51 } from './when';

const at = T51.at;
const REACH = 1300;
const S0 = 0.8;
/** The herd, leaders to drag, and where along it the camera looks: a little behind its leaders, so they are walking into the picture's open side. */
const LENGTH = 4600;
const BACK = 900;
let front = 0;
/** Where the town stands: far off, towards the sun and a little ahead. */
const TOWN = { x: 250, z: 7200 };

function build(): Herd {
  const trail = trailThrough(
    [
      [-9000, -40],
      [-3000, -10],
      [0, 0],
      [3000, 30],
      [9000, 120],
    ],
    12,
  );
  front = trail.pts.findIndex((p) => p.x >= 0) * trail.gap + BACK;
  const herd = strungOut({ trail, speed: PACE, front, length: LENGTH, half: 270, count: 220, gapAlong: 128, gapAcross: 70, leaders: 5, seed: 51 });
  const rand = prng(15);
  const beside = (back: number, side: 1 | -1, out: number, coat: number) => {
    const s = front - back;
    const e = edgeAt(herd, s);
    herd.beasts.push(rider(rand, s, side > 0 ? e.left + out : e.right - out, { coat }));
  };
  beside(60, 1, 150, 0);
  beside(140, -1, 170, 1);
  beside(1500, 1, 170, 2);
  beside(1650, -1, 180, 3);
  beside(2900, -1, 190, 4);
  // the trail boss, out ahead: he has seen it first
  herd.beasts.push(rider(rand, front + 520, -30, { coat: 1, drift: [0, 0, 0] }));
  // the animals nearest the camera are drawn fresh every frame
  herd.beasts
    .filter((b) => Math.abs(b.s0 - (front - BACK)) < 1500)
    .sort((a, b) => a.off - b.off)
    .slice(0, 13)
    .forEach((b) => (b.near = true));
  return herd;
}

let herd: Herd | null = null;
const placed: Placed[] = [];

function cam(t: number, time: number): Cam {
  const u = seg(t, 0, T51.seconds, calm);
  const p = along(herd!.trail, front - BACK + PACE * time);
  return { tx: p.x, tz: p.z, elev: lerp(0.086, 0.118, u), S: lerp(S0, S0 * 1.05, u), k: 1 / REACH, px: 800, py: lerp(640, 628, u) };
}

const SIL = '#3a1428';
const P = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };

/** The town on the horizon, with the sun behind it. */
function town(c: Ctx, L: Lens, time: number) {
  const K = c.getTransform().a;
  // (it stands still on the land: the herd's own travel, a few hundred units, hardly moves it)
  const here = { x: TOWN.x + L.tx - PACE * time, z: TOWN.z };
  const base = see(L, here.x, 0, here.z, P);
  // the dust and smoke of a town, lit from behind
  haze(c, base.x + 40, base.y - 16, 520, 70, '#ffb070', 0.3);
  skyline(c, L, here, time, SIL);
  // the track, going off east: two threads of light on the ground
  c.setTransform(K, 0, 0, K, 0, 0);
  const a0 = see(L, here.x - 1500, 0, here.z, P);
  const x0 = a0.x;
  const y0 = a0.y;
  const a1 = see(L, here.x + 9000, 0, here.z, P);
  const rails = c.createLinearGradient(x0, 0, a1.x, 0);
  rails.addColorStop(0, 'rgba(255,214,150,0.9)');
  rails.addColorStop(1, 'rgba(255,214,150,0.25)');
  c.strokeStyle = rails;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(x0, y0 + 0.5);
  c.lineTo(a1.x, a1.y + 0.5);
  c.stroke();
  // a few lamps lit already, and the engine's smoke standing up into the light
  const r = prng(77);
  for (let i = 0; i < 7; i++) {
    const s = see(L, here.x - 1500 + r() * 3800, 60 + r() * 60, here.z + 2100, P);
    glow(c, s.x, s.y, 7, '#ffd9a0', 0.55 + 0.2 * Math.sin(time * (0.7 + r()) + i));
    glow(c, s.x, s.y, 2.2, '#fff4dc', 0.9);
  }
  for (let i = 0; i < 9; i++) {
    const age = ((time * 0.11 + i / 9) % 1) * 9;
    const s = see(L, here.x + STACK_AT.x - 70 * age + 24 * Math.sin(i * 2.1 + age * 0.4), STACK_AT.h + 60 + 130 * age ** 0.8, here.z, P);
    const size = (5 + 5.5 * age ** 0.8) * (0.9 + 0.2 * Math.sin(i * 3.3));
    haze(c, s.x, s.y, size * 1.25, size, '#ffcf9c', 0.5 * Math.min(1, age * 2) * (1 - age / 9) ** 1.2);
  }
}

function herdAt(c: Ctx, f: Frame): Lens {
  herd ??= build();
  const time = f.life;
  placeAll(herd, time, placed);
  const L = lens(cam(f.t, time));
  paintHerd(c, f, L, placed, {
    sun: TRAIL_SUN,
    time,
    f0: S0 * REACH,
    puffs: dustOf(herd, time, 110),
    focus: [760, 330],
    beyond: (g, l) => town(g, l, time),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  return L;
}

export function paint51(c: Ctx, f: Frame) {
  const L = herdAt(c, f);
  const time = f.life;
  const base = see(L, TOWN.x + L.tx - PACE * time, 0, TOWN.z, P);
  word(c, f, 'Abilene, Kansas', base.x + 130, base.y - 104, seg(f.t, at(0, 0.6), at(0, 0.6) + 0.9, ease.out), 'center', 14);
  finish(c, f, L);
}
export const REHEARSE51 = [0, 3, 6, 9];
