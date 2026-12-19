/**
 * 1.2: not in your phone. The point of light leaves the phone, crosses a globe, and comes
 * down at a vast, low building, where the lights come on.
 *
 * One continuous camera move: back from the phone until the whole globe is in view, then in
 * on the place where the light landed, until the globe's edge is the horizon.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze, rrect, streak } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { airAt, chapterAir, CHIP, CX, CY, spark } from '../../look';
import type { Beat } from '../../../../src/engine/captions';
import { handover, settle, waiting } from '../kit';
import { PULSE, pulse11, pulseAt, ripple as pulseRing, SWELL } from './s11';
import { building, BUILDING, slitX } from './symbols';
import { script, timing } from './timing';

/** When things happen, in seconds. */
const FLOW = {
  seconds: 10.0,
  cues: [0.25, 2.25],
  beats: undefined as Beat[] | undefined,
  phone: 0.3,
  /** The camera pulls back from the phone to the globe. */
  back: [1.9, 3.1],
  /** The light crosses the globe. */
  fly: [3.1, 4.55],
  /** The camera goes in on where it landed. */
  dive: [4.5, 7.5],
  /** Found it: the light goes in, and the building wakes from the middle outwards. */
  found: 7.95,
};
/** The same, in beats: each sentence, then what it sets off. */
const BEATS: typeof FLOW = (() => {
  const b = script('1.2');
  b.move(0.35); // the point of light, at rest
  b.say(); // "It didn't happen on your phone."
  const phone = b.move(1.25); // the phone is drawn around it
  const back = b.move(1.5); // and left far behind: the globe
  b.say(); // "Your question flew to a data centre: a building full of computers."
  const fly = b.move(1.4); // it crosses the globe
  const dive = b.move(3.0); // the camera goes in on where it landed
  const found = b.move(0.45) + 0.45; // a held breath, and the light goes in
  b.move(2.0); // the building wakes
  return { seconds: b.now, cues: b.beats.map((s) => s.at), beats: b.beats, phone, back: [back, back + 1.2], fly: [fly, fly + 1.45], dive: [dive, dive + 3.0], found };
})();
export const T12 = () => timing(FLOW, BEATS);
/** How long the building takes to wake, once the light has gone in. */
const WAKE = 1.9;

/**
 * While the shot waits, the building goes on working: the wave of light that woke it keeps
 * leaving the middle and running out to both ends, slowly, one behind another. It comes in
 * from nothing and has no first or last wave, so there is no start to see.
 */
const WORK = { every: 3.4, length: 13, dip: 0.3, halo: 0.3 };
const wait = waiting();
/** How long 1.2 had waited when the viewer moved on: 1.3 cuts in on this building, and lets the wave die away. */
export const work12 = handover<number>();
/** How far slit `i` is from the middle, in slits. */
const far = (i: number) => Math.abs(i - (BUILDING.slits - 1) / 2);
/**
 * The building at work, `w` seconds into the wait, `amount` (0..1) of the way in: how bright
 * each slit burns (to multiply its light by), and the halo the passing wave gives it.
 */
export function working(w: number, amount: number) {
  const crest = (i: number) => (0.5 + 0.5 * Math.cos(2 * Math.PI * (far(i) / WORK.length - w / WORK.every))) ** 2;
  return {
    amount,
    lit: (i: number) => 1 - WORK.dip * amount * (1 - crest(i)),
    halo: (i: number) => WORK.halo * amount * crest(i),
  };
}
/** The passing wave's light on each slit. Drawn around the building's own origin. */
export function halos(c: Ctx, halo: (i: number) => number) {
  for (let i = 0; i < BUILDING.slits; i++) {
    const v = halo(i);
    if (v > 0.003) glow(c, slitX(i), BUILDING.slitTop + BUILDING.slitH / 2, 84, CHIP.pale, v);
  }
}

/** The globe when all of it is in view. */
const G0 = { x: CX, y: CY + 15, r: 215 };
/** Where on its edge the light lands: this far round from the top. */
const ROUND = (48 * Math.PI) / 180;
const LAND: [number, number] = [G0.x + G0.r * Math.sin(ROUND), G0.y - G0.r * Math.cos(ROUND)];
/** Where the building's base ends up, and how wide the globe is by then. */
export const GROUND: [number, number] = [CX, 452];
const R_END = G0.r * 1800;

/** The light's path over the globe: up off the surface and down on the far edge. */
const path = (u: number): [number, number] => {
  const a = [CX, CY];
  const b = [836, -86];
  return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * LAND[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * LAND[1]];
};

/**
 * The globe: a dark ball with a lit edge and a few lines of latitude and longitude. `at` is
 * the point on its edge that the camera holds, `turn` how far round from the top that point is.
 * Far enough in, the edge is the horizon and the ball is the ground.
 */
export function globe(c: Ctx, at: [number, number], r: number, turn: number, lines: number, a: number) {
  if (a <= 0.003) return;
  const gx = at[0] - r * Math.sin(turn);
  const gy = at[1] + r * Math.cos(turn);
  // only the part of the edge that can be in the picture: the circle may be hundreds of thousands of units across
  const half = Math.min(Math.PI, 2400 / r);
  const mid = turn - Math.PI / 2;
  const edge = () => {
    c.beginPath();
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const th = mid - half + (2 * half * i) / N;
      const x = gx + r * Math.cos(th);
      const y = gy + r * Math.sin(th);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
  };
  c.save();
  c.globalAlpha *= a;
  // the ball: dark, a little lighter towards its edge
  edge();
  if (half < Math.PI) {
    // close the slice well below the picture
    const d = 2600;
    c.lineTo(gx + r * Math.cos(mid + half) - d * Math.cos(mid), gy + r * Math.sin(mid + half) - d * Math.sin(mid));
    c.lineTo(gx + r * Math.cos(mid - half) - d * Math.cos(mid), gy + r * Math.sin(mid - half) - d * Math.sin(mid));
  }
  c.closePath();
  // (a gradient across a circle this large loses its precision: close in, it runs straight down from the edge)
  const depth = Math.min(r, 260);
  const fill =
    r < 2000
      ? c.createRadialGradient(gx, gy, r - depth, gx, gy, r)
      : c.createLinearGradient(at[0] - depth * Math.sin(turn), at[1] + depth * Math.cos(turn), at[0], at[1]);
  fill.addColorStop(0, '#050620');
  fill.addColorStop(0.6, '#07082B');
  fill.addColorStop(1, '#0F0F45');
  c.fillStyle = fill;
  c.fill();

  if (lines > 0.003) {
    c.save();
    c.clip();
    c.translate(gx, gy);
    c.rotate(turn - ROUND);
    c.strokeStyle = rgba(CHIP.line, 0.3 * lines);
    c.lineWidth = 1;
    c.beginPath();
    for (const lat of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const w = Math.sqrt(1 - lat * lat) * r;
      c.moveTo(-w, lat * r);
      c.lineTo(w, lat * r);
    }
    for (const lon of [0, 0.34, 0.66, 0.9]) {
      c.moveTo(lon * r, -r);
      c.ellipse(0, 0, Math.max(0.01, lon * r), r, 0, -Math.PI / 2, Math.PI * 1.5);
    }
    c.stroke();
    c.restore();
  }
  // its edge: a hairline of light, and the thin air above it
  c.globalCompositeOperation = 'lighter';
  edge();
  for (const [w, al] of [[16, 0.05], [6, 0.12], [1.6, 0.7]]) {
    c.strokeStyle = rgba(CHIP.pale, al);
    c.lineWidth = w;
    c.stroke();
  }
  c.restore();
}

/**
 * A phone's outline as one path that starts at the middle of its top edge and runs all the way
 * round, so that drawing it on (a dash that grows from nothing to the whole length) starts and
 * ends at the same point and leaves no gap. Returns the path's length.
 */
function phoneOutline(c: Ctx, w: number, h: number, r: number): number {
  const x = w / 2;
  const y = h / 2;
  c.beginPath();
  c.moveTo(0, -y);
  c.lineTo(x - r, -y);
  c.arc(x - r, -y + r, r, -Math.PI / 2, 0);
  c.lineTo(x, y - r);
  c.arc(x - r, y - r, r, 0, Math.PI / 2);
  c.lineTo(-x + r, y);
  c.arc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  c.lineTo(-x, -y + r);
  c.arc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  c.lineTo(0, -y);
  return 2 * (w + h) - 8 * r + TAU * r;
}

/**
 * The building on the ground, as the shot leaves it: every light on. 1.3 opens on exactly this.
 * `halo` is the light of 1.2's waiting wave on each slit, for as long as 1.3 carries it.
 */
export function landed(c: Ctx, lit: (i: number) => number = () => 1, a = 1, halo?: (i: number) => number) {
  globe(c, GROUND, R_END, 0, 0, a);
  haze(c, GROUND[0], GROUND[1] - 30, 880, 150, CHIP.violet, 0.2 * a);
  c.save();
  c.translate(...GROUND);
  building(c, 1, lit, a);
  if (halo) {
    c.globalAlpha *= a;
    halos(c, halo);
  }
  c.restore();
}

/**
 * The globe and the building on it at one moment of the dive: 0 is the whole globe in view,
 * 1 is landed (exactly `landed`). 6.4 runs the dive backwards, at the viewer's hand.
 */
export function diveAt(c: Ctx, dive: number, a = 1) {
  const turn = ROUND * (1 - seg(dive, 0, 0.5, ease.io));
  const hold: [number, number] = [lerp(LAND[0], GROUND[0], seg(dive, 0, 0.62, ease.io)), lerp(LAND[1], GROUND[1], seg(dive, 0, 0.62, ease.io))];
  const r = G0.r * 1800 ** dive;
  const near = seg(dive, 0.55, 1);
  if (near > 0) haze(c, hold[0], hold[1] - 30, 880, 150, CHIP.violet, 0.2 * near * a);
  globe(c, hold, r, turn, 1 - seg(dive, 0.05, 0.4), a);
  const size = r / R_END;
  if (size * BUILDING.w > 1.2) {
    c.save();
    c.translate(...hold);
    c.rotate(turn);
    c.scale(size, size);
    building(c, size, () => 1, seg(size * BUILDING.w, 1.2, 14) * a);
    c.restore();
  }
  // far out, the building is only a point of light on the globe's edge
  glow(c, hold[0], hold[1], 26, CHIP.pale, 0.9 * (1 - seg(dive, 0.25, 0.6)) * a);
}

export function paint12(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T12();
  const back = seg(t, T.back[0], T.back[1], ease.io);
  const fly = seg(t, T.fly[0], T.fly[1], ease.io);
  const dive = seg(t, T.dive[0], T.dive[1], ease.sine);
  // Found it. The camera arrives over a dark building with the light hanging in front of it.
  // A held breath; the light goes in; and the building wakes from that point outwards.
  /** When the wave of light reaches slit `i`. */
  const reached = (i: number) => T.found + 0.04 + far(i) * 0.062;
  // (while the shot waits, the wave goes on leaving the middle)
  const w = wait(f);
  work12.leave(f, w);
  const work = working(w, settle(w, 1.6));
  const lit = (i: number) => seg(t, reached(i), reached(i) + 0.38, ease.out) * work.lit(i);
  // (1.1's point of light, if it was in the middle of a pulse when the viewer moved on: the pulse finishes)
  const was = pulse11.take(f);
  const pulse = was && Math.floor((was + f.life) / PULSE) === Math.floor(was / PULSE) ? pulseAt(was + f.life) : pulseAt(0);
  /** The light goes in. */
  const enter = seg(t, T.found - 0.3, T.found, ease.in);
  /** The building has woken (0..1 over the whole of it), and the flash of the moment it starts. */
  const on = seg(t, T.found, T.found + 1.2);
  const flash = seg(t, T.found - 0.03, T.found + 0.85);
  const woken = seg(t, T.found, T.found + WAKE);
  const air = chapterAir(11);
  const at = airAt(f, LOW, 0.75 - 0.25 * dive + 0.45 * on);

  camera(c, f.film, () => {
    air.behind(c, at);

    // The globe, from the moment the camera is far enough back to see it.
    const turn = ROUND * (1 - seg(dive, 0, 0.5, ease.io));
    const hold: [number, number] = [lerp(LAND[0], GROUND[0], seg(dive, 0, 0.62, ease.io)), lerp(LAND[1], GROUND[1], seg(dive, 0, 0.62, ease.io))];
    const r = G0.r * (dive > 0 ? 1800 ** dive : lerp(0.55, 1, seg(t, T.back[0] + 0.45, T.back[1] + 0.15, ease.out)));
    const seen = seg(t, T.back[0] + 0.45, T.back[1] - 0.1);
    if (seen > 0) {
      // (before the dive the globe is held by its middle, so it grows where the light is)
      const grip: [number, number] = dive > 0 ? hold : [G0.x + r * Math.sin(ROUND), G0.y - r * Math.cos(ROUND)];
      const near = seg(dive, 0.55, 1);
      // (the air behind the building swells as it wakes, and settles to how 1.3 finds it)
      const swell = Math.sin(Math.PI * woken ** 0.6) ** 2;
      if (near > 0) haze(c, hold[0], hold[1] - 30, 880, 150 + 40 * swell, CHIP.violet, (0.2 + 0.2 * swell) * near);
      globe(c, grip, r, turn, 1 - seg(dive, 0.05, 0.4), seen);
      // the building, where the light came down: too small to see until the camera is nearly there
      const size = r / R_END;
      if (size * BUILDING.w > 1.2) {
        c.save();
        c.translate(...hold);
        c.rotate(turn);
        c.scale(size, size);
        building(c, size, lit, seg(size * BUILDING.w, 1.2, 14));
        // the wave of light, as it passes each slit: for a moment it burns brighter than it will rest
        if (flash > 0 && woken < 1) {
          for (let i = 0; i < BUILDING.slits; i++) {
            const crest = Math.sin(Math.PI * seg(t, reached(i), reached(i) + 0.75) ** 0.55) ** 2;
            if (crest > 0.003) glow(c, slitX(i), BUILDING.slitTop + BUILDING.slitH / 2, 84, CHIP.pale, 0.42 * crest);
          }
        }
        if (work.amount > 0) halos(c, work.halo);
        c.restore();
      }
    }

    // The phone: drawn in one stroke of light around the point; then the camera leaves it far behind.
    const drawn = seg(t, T.phone, T.phone + 0.9, ease.io);
    if (drawn > 0 && back < 1) {
      const s = lerp(1, 0.015, back);
      const w = 156;
      const h = 316;
      c.save();
      c.translate(CX, CY);
      c.scale(s, s);
      c.globalAlpha = 1 - seg(back, 0.55, 0.95);
      const glass = c.createLinearGradient(0, -h / 2, 0, h / 2);
      glass.addColorStop(0, rgba('#1B1A58', 0.5 * drawn));
      glass.addColorStop(1, rgba('#0C0C34', 0.5 * drawn));
      c.fillStyle = glass;
      rrect(c, -w / 2, -h / 2, w, h, 30);
      c.fill();
      // The outline: one stroke of light, all the way round. While it is being drawn it is a
      // dash that grows from the top; once it has gone round, it is simply the closed outline.
      c.strokeStyle = rgba(CHIP.pale, 0.85);
      c.lineWidth = 2 / Math.max(s, 0.2);
      c.lineJoin = 'round';
      if (drawn < 1) {
        const around = phoneOutline(c, w, h, 30);
        c.setLineDash([around * drawn, around * 2]);
        c.lineCap = 'round';
        c.stroke();
        c.setLineDash([]);
      } else {
        rrect(c, -w / 2, -h / 2, w, h, 30);
        c.stroke();
      }
      c.fillStyle = rgba(CHIP.pale, 0.6 * seg(drawn, 0.8, 1));
      rrect(c, -17, -h / 2 + 15, 34, 5, 2.5);
      c.fill();
      c.restore();
    }

    // The point of light: at rest, then in flight with a tail, then down.
    const [x, y] = dive > 0 ? hold : path(fly);
    if (fly > 0 && fly < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      const N = 28;
      for (let i = 0; i < N; i++) {
        const u0 = Math.max(0, fly - 0.5 * ((i + 1) / N));
        const u1 = Math.max(0, fly - 0.5 * (i / N));
        const [ax, ay] = path(u0);
        const [bx, by] = path(u1);
        const fade = (1 - i / N) ** 2;
        c.strokeStyle = rgba(CHIP.pale, 0.8 * fade);
        c.lineWidth = 0.6 + 4.4 * fade;
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.stroke();
      }
      c.restore();
    }
    // it lands: one ripple along the ground
    const ripple = seg(t, T.fly[1] - 0.05, T.fly[1] + 0.9, ease.out);
    if (ripple > 0 && ripple < 1) {
      streak(c, x, y, 40 + 200 * ripple, 5, CHIP.pale, 0.8 * (1 - ripple) ** 1.5, dive > 0 ? turn : ROUND);
      glow(c, x, y, 60 + 80 * ripple, CHIP.pale, 0.5 * (1 - ripple));
    }
    // far away it is small; over the building it hangs in front of the dark face, and goes in
    const size = lerp(1, 0.5, back) * (1 + 0.5 * Math.sin(Math.PI * fly)) * lerp(1, 1.5, seg(dive, 0.5, 0.9)) * (1 - 0.8 * enter) * (1 + SWELL * pulse.swell);
    const sy = y - 60 * seg(dive, 0.55, 0.98, ease.io);
    // (only a ripple that had already left it: none starts here)
    if (was && pulseAt(was).ring > 0) pulseRing(c, x, sy, pulse.ring, 1 - back);
    spark(c, x, sy, size, 1 - seg(t, T.found - 0.06, T.found + 0.1));
    // and where it went in: one flash, and the same ripple as when it landed, along the whole building
    if (flash > 0 && flash < 1) {
      const out = ease.out(flash);
      glow(c, x, sy, 90 + 300 * out, CHIP.pale, 0.75 * (1 - flash) ** 2);
      glow(c, x, sy, 50 + 90 * out, CHIP.hot, 0.9 * (1 - flash) ** 3);
      streak(c, x, y, 80 + 760 * out, 7, CHIP.pale, 0.8 * (1 - flash) ** 1.6);
    }
    air.over(c, at);
  });
  air.grain(c, at);
}
