/**
 * 6.2 to 6.4: the package, and the way back out.
 * 6.2  Towers of memory rise beside the chip, floor by floor; data pours in and the chip lights.
 *      (The approved v1 motion test, on its own clock.)
 * 6.3  The assembly on its thin base of wiring, which locks on to a sturdier one: packaging.
 *      Then, off to the side, the long queue of chips still waiting for it.
 * 6.4  The viewer zooms back out: package, server board, rack, building, globe. The reverse
 *      of 1.3 and of 1.2's dive. At the end the chat's answer types itself out again.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { LOW } from '../../../../src/engine/atmosphere';
import { clamp, ease, lerp, rgba, seg, withAffine, zoomCamera, type Ctx, type Portal } from '../../../../src/engine/draw';
import { camera, glow, haze, put, tag } from '../../../../src/engine/house';
import { CHIP, CX, CY } from '../../look';
import { during, figures, hairline, handover, onward, plan, serif, size, stage, stroke } from '../kit';
import { paint11, T11 } from '../ch1/s11';
import { diveAt } from '../ch1/s12';
import { HALL, HOT_CHIP, HOT_RACK, HOT_TRAY, portal, PORTALS } from '../ch1/s13';
import { chip, CHIP_SIZE, rack, rows, tray } from '../ch1/symbols';
import { box, chipDark, CY as DY, diorama, filled, GROUND_RINGS, hy, P, T63 } from './towers';

export const T62 = plan('6.2', { lead: 0.4, tail: 2.9 });
export const T63S = plan('6.3', { lead: 0.4, tail: 2.0 });
export const T64 = plan('6.4', { lead: 0.4, tail: 0.8 });

/**
 * 6.2's clock runs on while it waits: the data goes on pouring down the lanes into the chip.
 * 6.3 cuts in on the same towers, so 6.2 says where its streams were when the viewer moved on
 * and 6.3 carries them on from there: no particle jumps at the cut.
 */
const clock62 = onward();
const streams = handover<number>();

export function paint62(c: Ctx, f: Frame) {
  // (the test's sentence began at 0.2 on its clock; ours begins at 0.4)
  const t = clock62(f) - 0.2;
  streams.leave(f, t);
  const fill = filled(t);
  stage(c, f, { intensity: lerp(LOW, 0.5, fill), glow: 0.25 + 0.75 * fill, rings: GROUND_RINGS, bloom: 0.45 }, () => diorama(c, f.k, t, f.life));
}

// ---------------------------------------------------------------- 6.3

const THIN = 3.4;
const STURDY = 3.65;

/** The two bases under the assembly: the thin one of tiny wires, and the sturdier one it locks on to. */
function bases(c: Ctx, wires: number, sturdy: number, lock: number) {
  // the sturdier base comes up from below
  if (sturdy > 0) {
    const drop = (1 - ease.out(sturdy)) * 1.1;
    c.save();
    c.globalAlpha *= clamp(sturdy * 2.5);
    box(c, -STURDY, -STURDY, STURDY, STURDY, -0.4 - drop, -0.09 - drop, '#1B1A5E', '#0C0C32', '#111044');
    c.strokeStyle = rgba(CHIP.pale, 0.45 + 0.5 * lock);
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(...P(-STURDY, STURDY, -0.09 - drop));
    c.lineTo(...P(STURDY, STURDY, -0.09 - drop));
    c.lineTo(...P(STURDY, -STURDY, -0.09 - drop));
    c.stroke();
    c.restore();
  }
  // the thin base: a sheet, packed with tiny wires
  if (wires > 0) {
    c.save();
    c.globalAlpha *= wires;
    box(c, -THIN, -THIN, THIN, THIN, -0.07, 0, rgba('#2B2A7A', 0.55), '#17174F', '#1D1C60');
    c.strokeStyle = rgba(CHIP.pale, 0.3);
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = -THIN + 0.15; i < THIN; i += 0.15) {
      c.moveTo(...P(i, -THIN));
      c.lineTo(...P(i, THIN));
      c.moveTo(...P(-THIN, i));
      c.lineTo(...P(THIN, i));
    }
    c.stroke();
    hairline(c, 0.9, 1.6, CHIP.hot);
    c.beginPath();
    c.moveTo(...P(-THIN, THIN));
    c.lineTo(...P(THIN, THIN));
    c.lineTo(...P(THIN, -THIN));
    c.lineTo(...P(-THIN, -THIN));
    c.closePath();
    c.stroke();
    c.restore();
  }
  if (lock > 0) {
    const [x, y] = P(THIN, THIN, -0.08);
    glow(c, x, y, 260, CHIP.pale, 0.5 * lock);
  }
}

/** The whole package in frame: how much smaller than the towers' own shot, and how high it sits. */
const PACK = { g: 0.72, y: 385 };

/** The queue: where its head stands, and the step from one waiting chip to the next. */
const QUEUE = { x: 890, y: 500, dx: 72, dy: -41.6, n: 11, s: 0.27 };

/** 6.3's clock runs on while it waits: the data goes on flowing, and the queue goes on shifting from foot to foot. */
const clock63 = onward();

export function paint63(c: Ctx, f: Frame) {
  const t = clock63(f);
  const [S1, S2, S3, S4] = T63S.cues;
  // (the towers' clock: carried on from 6.2 if the shot was reached by watching it, with the chip long since full)
  const handed = streams.take(f);
  const from = handed !== null && handed >= T63.fill[1] + 0.5 ? handed : T63.key;
  // the thin base shows itself; the sturdier one comes up and locks
  const wires = seg(t, S1 + 2.0, S1 + 2.9, ease.out);
  const sturdy = seg(t, S1 + 3.7, S1 + 4.6);
  const lock = during(t, S1 + 4.5, S1 + 5.5, 0.12, 0.7);
  // then the camera stands back, and there is the queue
  const back = seg(t, S3 - 0.2, S3 + 1.4, ease.io);
  const off = seg(t, S1 + 0.9, S1 + 2.3, ease.io);
  const g = lerp(lerp(1, PACK.g, off), 0.58, back);
  const [px, py] = [lerp(CX, 470, back), lerp(lerp(DY, PACK.y, off), 420, back)];
  const said = during(t, S4 + 0.1, S4 + 2.6, 0.4, 0.9);
  const fs = size(f, 14, 10.5);

  stage(c, f, { intensity: 0.42, glow: 0.8, rings: [], bloom: 0.45 }, () => {
    c.save();
    c.translate(px, py);
    c.scale(g, g);
    c.translate(-CX, -DY);
    if (said > 0) glow(c, CX, DY - 30, 620, CHIP.violet, 0.4 * said);
    diorama(c, f.k, from + t, f.life, () => bases(c, wires, sturdy, lock));
    c.restore();

    const thin = during(t, S1 + 2.2, S3 - 0.2, 0.5, 0.5);
    tag(c, 'a thin base of tiny wires', 452, 556, CHIP.pale, 0.85 * thin, 'center', fs);
    hairline(c, 0.5 * thin, 1, CHIP.pale);
    stroke(c, 510, 540, 580, 486);
    const named = seg(t, S2 + 0.3, S2 + 0.9, ease.out);
    serif(c, 'Packaging', lerp(250, 470, back), lerp(150, 118, back), size(f, 44, 18), CHIP.hot, named, 'center', 460);

    // the queue: chips, finished, waiting their turn
    for (let i = QUEUE.n - 1; i >= 0; i--) {
      const a = seg(t, S3 + 1.2 + i * 0.13, S3 + 1.7 + i * 0.13, ease.out) * lerp(1, 0.18, (i / (QUEUE.n - 1)) ** 1.5);
      if (a <= 0) continue;
      c.save();
      c.translate(QUEUE.x + i * QUEUE.dx, QUEUE.y + i * QUEUE.dy + 3 * Math.sin(t * 1.3 + i * 0.9));
      c.scale(QUEUE.s, QUEUE.s);
      c.translate(-CX, -DY);
      c.globalAlpha = a;
      glow(c, CX, DY, 300, CHIP.violet, 0.55);
      put(c, chipDark(f.k));
      c.restore();
    }
    const waiting = seg(t, S3 + 2.6, S3 + 3.2, ease.out);
    tag(c, 'chips waiting to be packaged', 1230, 452, CHIP.pale, 0.8 * waiting, 'center', fs);
    figures(c, '2023', 1230, 500, size(f, 34, 16), CHIP.ink, 0.9 * waiting, 'center', 500);
  });
}

// ---------------------------------------------------------------- 6.4

/** The camera's own scale: 0 the building on the ground … 4 the chip, 5 the package filling the frame. */
const WAY: Portal[] = [...PORTALS, portal([CX, CY], [CX, PACK.y + (hy - DY) * PACK.g], 2.3)];
/** The viewer's scale, as the kit's zoom counts it: 0 globe, 1 building, 2 rack, 3 server board, 4 package. */
export const LEVELS = ['globe', 'building', 'rack', 'server board', 'package'];

/**
 * The chat, open, while a shot waits on it: the light it is made of swells and sinks round it,
 * slowly. `u` is how far it has swelled, 0 to 1. Painted over the chat, through the same camera.
 * (6.4 ends on the chat, and so does 7.2.)
 */
export function chatGlow(c: Ctx, f: Frame, u: number) {
  if (u <= 0.003) return;
  camera(c, f.film, () => {
    haze(c, CX, CY + 6, 620, 290, CHIP.violet, 0.38 * u);
    haze(c, CX, CY + 6, 420, 170, CHIP.blue, 0.16 * u);
  });
}
/** How far the chat's glow has swelled, `w` seconds into a wait: from nothing, round and round. */
export const chatBreath = (w: number) => (w > 0 ? 0.5 - 0.5 * Math.cos((2 * Math.PI * w) / 4.6) : 0);

export interface ZoomState {
  z: number;
  shown: number;
  ended: boolean;
  endedAt: number;
  film: number;
}
export const zoomState = (): ZoomState => ({ z: 4, shown: 4, ended: false, endedAt: -1, film: -1 });

export function paint64(c: Ctx, f: Frame, s: ZoomState) {
  const dt = f.live && s.film >= 0 ? clamp(f.film - s.film, 0, 0.1) : 1;
  s.film = f.film;
  s.shown += (s.z - s.shown) * (1 - Math.exp(-dt * 9));
  const zs = s.shown;
  const out = s.ended && zs < 0.02;
  if (out && s.endedAt < 0) s.endedAt = f.film;
  if (!out) s.endedAt = -1;
  const since = out ? (f.live ? f.film - s.endedAt : 99) : 0;
  // all the way out: the globe goes dark, and the chat's answer types itself out again
  if (since > 1.0) {
    const T = T11();
    paint11(c, { ...f, t: Math.min(T.fall - 0.1, T.ask + (since - 1.0)) });
    // (and it does not stop there: once the answer is out, the chat glows on for as long as the viewer stays)
    // (the replay holds from the answer's last letter to `T.fall - 0.1`, some two or three seconds: the glow begins within that hold)
    const out = T.fall - 0.1 - T.ask - 2.5;
    if (f.live) chatGlow(c, f, chatBreath(since - 1.0 - out));
    return;
  }
  // the viewer's scale to the camera's: the package is two pictures deep, and the hall lies between building and rack
  const dive = clamp(zs);
  const z = zs >= 3 ? 3 + 2 * (zs - 3) : zs >= 2 ? zs : zs >= 1 ? 2 * (zs - 1) : 0;
  const { j, f: into, m } = zoomCamera(WAY, z);
  const shown = (i: number) => (i === j ? 1 - seg(into, 0.42, 0.9) : i === j + 1 ? seg(into, 0.18, 0.62) : 0);
  const pictures: ((px: number) => void)[] = [
    () => diveAt(c, dive, 1 - seg(since, 0.1, 0.9)),
    (px) => {
      c.translate(...HALL);
      rows(c, px, HOT_RACK);
    },
    (px) => {
      c.translate(CX, CY - 5);
      rack(c, px, HOT_TRAY, seg(px, 0.5, 1));
    },
    (px) => {
      c.translate(CX, CY);
      tray(c, px, HOT_CHIP, (i) => 1.55 + 0.75 * Math.sin(f.film * 3.4 - i * 1.25) ** 2, seg(px, 0.45, 1), 1);
    },
    (px) => {
      c.translate(CX, CY);
      chip(c, CHIP_SIZE, px, 1, 1);
    },
    () => {
      c.translate(CX, PACK.y);
      c.scale(PACK.g, PACK.g);
      c.translate(-CX, -DY);
      diorama(c, f.k, T63.key + f.film, f.life, () => bases(c, 1, 1, 0));
    },
  ];

  stage(c, f, { intensity: z > 4.2 ? 0.42 : LOW, glow: lerp(0.75, 0.2, seg(since, 0, 1)), bloom: 0.45 }, () => {
    pictures.forEach((draw, i) => {
      const a = shown(i);
      if (a <= 0.003) return;
      c.save();
      c.globalAlpha = i === 0 ? 1 : a;
      withAffine(c, m[i], () => draw(m[i].s));
      c.restore();
    });
    // the pictures sink into the dark before they reach the slider
    const floor = c.createLinearGradient(0, 470, 0, 560);
    floor.addColorStop(0, rgba(CHIP.bg0, 0));
    floor.addColorStop(1, rgba(CHIP.bg0, 1));
    c.fillStyle = floor;
    c.globalAlpha = seg(zs, 0.9, 1.3) * (1 - seg(zs, 3.75, 4));
    c.fillRect(-200, 470, 2000, 700);
    c.globalAlpha = 1;
    if (j === 0 && zs >= 1) haze(c, CX, CY + 40, 900, 520, CHIP.violet, 0.34 * Math.sin(Math.PI * seg(into, 0.25, 0.95)) ** 1.5);
  });
}
