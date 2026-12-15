/**
 * The cattle drive's figures: a Texas longhorn and a mounted rider, from the side and from
 * straight above. Shapes only: how they are lit and coloured belongs to whoever draws them.
 *
 * Nothing here is a drawn frame. A figure is posed by where it is in its stride (`phase`,
 * 0..1), and its legs are solved from where its hooves are: a hoof on the ground stays exactly
 * where it was put down while the body travels over it, so a figure that moves `strideOf(gait)`
 * for every whole turn of `phase` never slides.
 *
 *   npx tsx scripts/draw.ts topics/cattle-drive/herd/anatomy.ts sheet
 */
import { TAU, clamp, lerp, type Ctx } from '../../../src/engine/draw';

type P2 = [number, number];

/**
 * What a figure's shapes are drawn with: filled, as a rule. `inked` draws each of them some
 * other way while `draw` runs.
 *  - `outlined` strokes each instead, with the current stroke: laid down before the fill, that
 *    is a line of light round the whole figure, since everything inside it is covered again.
 *  - `shaded` fills each with the canvas as it was when called, not as the part has moved it:
 *    so one gradient runs unbroken over the whole figure, legs and body alike.
 */
let ink = (c: Ctx) => c.fill();
export function inked(how: (c: Ctx) => void, draw: () => void) {
  const keep = ink;
  ink = how;
  try {
    draw();
  } finally {
    ink = keep;
  }
}
const whole = (c: Ctx, put: (c: Ctx) => void) => {
  const base = c.getTransform();
  return (g: Ctx) => {
    const now = g.getTransform();
    g.setTransform(base);
    put(g);
    g.setTransform(now);
  };
};
export const outlined = (c: Ctx, draw: () => void) => inked(whole(c, (g) => g.stroke()), draw);
export const shaded = (c: Ctx, draw: () => void) => inked(whole(c, (g) => g.fill()), draw);

// ------------------------------------------------------------------ the walk

export interface Gait {
  /** How far a hoof travels under the body while it is on the ground. */
  stance: number;
  /** The share of the stride a hoof spends on the ground. */
  duty: number;
  /** How high a hoof is carried. */
  lift: number;
}
export const STEER_GAIT: Gait = { stance: 23, duty: 0.62, lift: 6.5 };
/** How far the steer's body is carried above where it was first drawn: its legs are longer than its barrel is deep. */
const RISE = 7;
export const HORSE_GAIT: Gait = { stance: 27, duty: 0.62, lift: 8 };
/**
 * The run. A gallop is four beats and then nothing: the hind feet land one after the other,
 * then the fore feet, and then all four are off the ground while the animal is thrown forward.
 * A steer's is short and heavy beside a horse's.
 */
export const STEER_RUN: Gait = { stance: 40, duty: 0.25, lift: 15 };
export const HORSE_RUN: Gait = { stance: 50, duty: 0.23, lift: 19 };
/** When in the stride each foot comes down, running: near hind, far hind, near fore, far fore (the offsets `hoof` is asked with). */
const RUN_BEATS = { nearHind: 0, farHind: 0.9, nearFore: 0.58, farFore: 0.48 };
/** Ground covered in one whole stride, for a figure drawn at scale 1. */
export const strideOf = (g: Gait) => g.stance / g.duty;

const WALK_BEATS = { nearHind: 0, farHind: 0.5, nearFore: 0.25, farFore: 0.75 };

/** A hoof at one moment of its own cycle: how far ahead of its rest spot, and how high. */
function hoof(p: number, g: Gait, amp: number): P2 {
  p -= Math.floor(p);
  // on the ground: carried back under the body at the body's own speed
  if (p < g.duty) return [(0.5 - p / g.duty) * g.stance * amp, 0];
  // in the air: it leaves and lands at the ground's speed, so there is no snap at either end
  const u = (p - g.duty) / (1 - g.duty);
  const m = (-g.stance * (1 - g.duty)) / g.duty;
  const u2 = u * u;
  const u3 = u2 * u;
  const x = (2 * u3 - 3 * u2 + 1) * (-g.stance / 2) + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * (g.stance / 2) + (u3 - u2) * m;
  const s = Math.sin(Math.PI * u);
  return [x * amp, g.lift * s * s * amp];
}

/** The body sinks a little each time a pair of legs is spread widest: twice a stride. */
const dip = (p: number, amp: number) => 1.6 * amp * (0.5 + 0.5 * Math.cos(TAU * 2 * (p - 0.06)));

/** A tapered limb segment from a to b. */
function limb(c: Ctx, a: P2, b: P2, wa: number, wb: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  c.beginPath();
  c.moveTo(a[0] + nx * wa, a[1] + ny * wa);
  c.lineTo(b[0] + nx * wb, b[1] + ny * wb);
  c.arc(b[0], b[1], wb, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
  c.lineTo(a[0] - nx * wa, a[1] - ny * wa);
  c.arc(a[0], a[1], wa, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
  c.closePath();
  ink(c);
}

/**
 * One leg, from its joint in the body to its hoof: the middle joint is found from the two
 * bone lengths. `bend` is which way that joint points: 1 forward (a knee), -1 back (a hock).
 */
/** Where a leg's foot is: its hoof's place, pulled in if the leg cannot reach it. */
function footOf(top: P2, rest: number, h: P2, upper: number, lower: number, w: number): P2 {
  const fx = rest + h[0];
  const fy = -h[1] - w * 0.55;
  const dx = fx - top[0];
  const dy = fy - top[1];
  const d = Math.hypot(dx, dy);
  const reach = upper + lower - 0.02;
  return d > reach ? [top[0] + (dx * reach) / d, top[1] + (dy * reach) / d] : [fx, fy];
}
function leg(c: Ctx, top: P2, rest: number, h: P2, upper: number, lower: number, bend: 1 | -1, w: number) {
  const [fx, fy] = footOf(top, rest, h, upper, lower, w);
  const dx = fx - top[0];
  const dy = fy - top[1];
  const d = Math.hypot(dx, dy);
  const inner = Math.acos(clamp((upper * upper + d * d - lower * lower) / (2 * upper * d), -1, 1));
  const ang = Math.atan2(dy, dx) - bend * inner;
  const k: P2 = [top[0] + Math.cos(ang) * upper, top[1] + Math.sin(ang) * upper];
  limb(c, top, k, w, w * 0.64);
  limb(c, k, [fx, fy], w * 0.62, w * 0.47);
  // the hoof, flat on the ground while the leg is down, toe dropped while it is carried
  const tip = clamp(h[1] / 4) * 0.5 * bend;
  c.beginPath();
  c.ellipse(fx + w * 0.22, fy + w * 0.08, w * 0.74, w * 0.5, tip, 0, TAU);
  ink(c);
}

/** A horn as a tapered sweep through three points. */
function horn(c: Ctx, a: P2, m: P2, tip: P2, w: number) {
  const dx = m[0] - a[0];
  const dy = m[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w;
  const ny = (dx / l) * w;
  c.beginPath();
  c.moveTo(a[0] + nx, a[1] + ny);
  c.quadraticCurveTo(m[0] + nx * 0.7, m[1] + ny * 0.7, tip[0], tip[1]);
  c.quadraticCurveTo(m[0] - nx * 0.7, m[1] - ny * 0.7, a[0] - nx, a[1] - ny);
  c.closePath();
  ink(c);
}

// ------------------------------------------------------------------ side-on

export interface SidePose {
  /** Where in the stride, 0..1 (any number: only its fraction counts). */
  phase: number;
  /** 0 standing still .. 1 walking. */
  amp?: number;
  /** 0 head carried, 1 grazing. */
  head?: number;
  /** Horn length, 1 = a good longhorn. */
  horn?: number;
  /** The tail's own swing, on top of the walk's: -1..1. */
  tail?: number;
  /** Running: the gallop, not the walk. */
  run?: boolean;
}
/** Which parts of a side-on figure to draw: so a lit figure can colour them differently. */
export interface SideParts {
  far?: boolean;
  body?: boolean;
  horns?: boolean;
  near?: boolean;
}
const ALL: SideParts = { far: true, body: true, horns: true, near: true };

/** How the body rides on its legs at this moment: a drop and a small tilt. */
function carriage(p: SidePose, foreAt: number, hindAt: number) {
  const amp = p.amp ?? 1;
  let dF = dip(p.phase + 0.25, amp);
  let dH = dip(p.phase, amp);
  if (p.run) {
    // the gallop rocks: the quarters sink as the hind feet take the weight, then the forehand
    // comes down onto the fore feet and the quarters are thrown up behind
    const rock = Math.cos(TAU * (p.phase - 0.14));
    dH = 5.5 + 4.5 * rock;
    dF = 5.5 - 4.5 * rock;
  }
  const drop = (dF + dH) / 2;
  const tilt = (dF - dH) / (foreAt - hindAt);
  const mid = (foreAt + hindAt) / 2;
  /** A point of the body, where the legs find it. */
  const at = (x: number, y: number): P2 => [x, y + drop + (x - mid) * tilt];
  return { drop, tilt, mid, at };
}

/** Where a side-on steer's head is: the poll (between the horns), and the way the face points. */
function steerHead(p: SidePose) {
  const h = clamp(p.head ?? 0);
  const nod = p.run ? Math.sin(TAU * (p.phase - 0.3)) * 2.6 : Math.sin(TAU * p.phase * 2 + 0.5) * 1.1 * (p.amp ?? 1);
  const poll: P2 = [lerp(46, 50, h), lerp(-59, -33, h) + nod];
  const face = lerp(0.72, 0.2, h); // radians from straight down, towards the front
  return { poll, face, h };
}

/**
 * A Texas longhorn from the side, facing +x, hooves on y = 0, about 100 long and 73 at the
 * withers. Fills with the current fillStyle (a silhouette, a shadow, a flat hide).
 */
export function steerSide(c: Ctx, p: SidePose, parts: SideParts = ALL) {
  const amp = p.amp ?? 1;
  const ph = p.phase;
  const g = p.run ? STEER_RUN : STEER_GAIT;
  const beat = p.run ? RUN_BEATS : WALK_BEATS;
  const b = carriage(p, 20.5, -22.5);
  // far legs first (they sit a little behind), then the body, then the near legs
  if (parts.far) {
    leg(c, b.at(18, -41.3), 18, hoof(ph + beat.farFore, g, amp), 20, 21.5, 1, 5);
    limb(c, b.at(-18, -56), b.at(-20, -45), 9, 6);
    leg(c, b.at(-20, -45), -22, hoof(ph + beat.farHind, g, amp), 22.5, 24, -1, 6);
  }
  if (parts.body || parts.horns) {
    c.save();
    c.translate(b.mid, b.drop - RISE);
    c.rotate(Math.atan(b.tilt));
    c.translate(-b.mid, 0);
    const { poll, face, h } = steerHead(p);
    if (parts.body) {
      // barrel
      c.beginPath();
      c.moveTo(-35, -52);
      c.bezierCurveTo(-33, -62, -22, -64, -9, -61);
      c.bezierCurveTo(2, -58.5, 10, -61, 19, -65);
      c.bezierCurveTo(28, -67.5, 36, -63, 37, -54);
      c.bezierCurveTo(38, -42, 35, -30, 28, -25);
      c.bezierCurveTo(16, -20, -4, -20, -19, -25);
      c.bezierCurveTo(-31, -29, -38, -40, -35, -52);
      c.closePath();
      ink(c);
      // neck: withers and brisket to the poll and the throat
      const throat: P2 = [poll[0] + Math.sin(face) * 6, poll[1] + 14];
      c.beginPath();
      c.moveTo(16, -64.5);
      c.quadraticCurveTo(lerp(34, 40, h), lerp(-68, -60, h), poll[0], poll[1] - 4);
      c.lineTo(throat[0], throat[1]);
      c.quadraticCurveTo(lerp(42, 44, h), lerp(-30, -22, h), 29, -24); // the dewlap
      c.closePath();
      ink(c);
      // head: a long wedge from the poll to the muzzle
      const mz: P2 = [poll[0] + Math.sin(face) * 19, poll[1] + Math.cos(face) * 19];
      limb(c, [poll[0] + 1, poll[1] + 4], mz, 7.4, 5);
      // ear
      c.beginPath();
      c.ellipse(poll[0] - 6, poll[1] + 4, 5.5, 2.2, -0.3, 0, TAU);
      ink(c);
      // tail, with its switch
      const sway = Math.sin(TAU * ph + 1) * 3 * amp + (p.tail ?? 0) * 7;
      if (p.run) {
        // a running steer carries its tail out behind it, and it whips
        const whip = Math.sin(TAU * ph + 0.6) * 6;
        c.beginPath();
        c.moveTo(-33, -59);
        c.quadraticCurveTo(-46, -66, -62, -56 + whip);
        c.lineTo(-62, -54 + whip);
        c.quadraticCurveTo(-45, -61, -32, -54);
        c.closePath();
        ink(c);
        c.beginPath();
        c.ellipse(-66, -54 + whip * 1.1, 6, 2.4, 0.2 + whip * 0.03, 0, TAU);
        ink(c);
      } else {
        c.beginPath();
        c.moveTo(-33, -58);
        c.quadraticCurveTo(-41, -53, -39 + sway, -24);
        c.lineTo(-37.2 + sway, -24);
        c.quadraticCurveTo(-38, -48, -32, -53);
        c.closePath();
        ink(c);
        c.beginPath();
        c.ellipse(-38 + sway * 1.1, -19, 2.4, 6, 0.08 - sway * 0.02, 0, TAU);
        ink(c);
      }
    }
    if (parts.horns) {
      // the head is turned a little to us, so both horns sweep out and up
      const hs = p.horn ?? 1;
      const hx = poll[0];
      const hy = poll[1] - 1;
      horn(c, [hx + 2, hy], [hx + 19 * hs, hy - 1 * hs], [hx + 30 * hs, hy - 21 * hs], 2.6);
      horn(c, [hx - 2, hy], [hx - 16 * hs, hy - 5 * hs], [hx - 23 * hs, hy - 25 * hs], 2.4);
    }
    c.restore();
  }
  if (parts.near) {
    leg(c, b.at(23, -41.3), 23, hoof(ph + beat.nearFore, g, amp), 20, 21.5, 1, 5.5);
    limb(c, b.at(-23, -56), b.at(-25, -45), 10, 6.8);
    leg(c, b.at(-25, -45), -27, hoof(ph + beat.nearHind, g, amp), 22.5, 24, -1, 6.8);
  }
}

/** The edges a low sun behind the animal would catch: the back, the neck, the horns. Strokes with the current strokeStyle. */
export function steerSideRim(c: Ctx, p: SidePose, parts: { back?: boolean; horns?: boolean } = { back: true, horns: true }) {
  const b = carriage(p, 20.5, -22.5);
  const { poll, h } = steerHead(p);
  c.save();
  c.translate(b.mid, b.drop - RISE);
  c.rotate(Math.atan(b.tilt));
  c.translate(-b.mid, 0);
  if (parts.back !== false) {
    c.beginPath();
    c.moveTo(-34.5, -54);
    c.bezierCurveTo(-32.5, -62.5, -22, -64.5, -9, -61.5);
    c.bezierCurveTo(2, -59, 10, -61.5, 17, -65);
    c.quadraticCurveTo(lerp(34, 40, h), lerp(-68.5, -60.5, h), poll[0] - 1, poll[1] - 4.5);
    c.stroke();
  }
  if (parts.horns !== false) {
    const hs = p.horn ?? 1;
    const hx = poll[0];
    const hy = poll[1] - 1;
    c.beginPath();
    c.moveTo(hx + 2, hy - 1.5);
    c.quadraticCurveTo(hx + 19 * hs, hy - 2.5 * hs, hx + 30 * hs, hy - 21 * hs);
    c.moveTo(hx - 2, hy - 1.5);
    c.quadraticCurveTo(hx - 16 * hs, hy - 6.5 * hs, hx - 23 * hs, hy - 25 * hs);
    c.stroke();
  }
  c.restore();
}

/**
 * A horse and its rider from the side, facing +x, hooves on y = 0: about 112 long, 80 at the
 * withers, the hat's crown near -128. People stay simple: a seat, a back, a hat. Without
 * `mounted` it is the horse alone: one of the spare horses, or one of a wagon's team.
 */
export function riderSide(c: Ctx, p: SidePose, mounted = true, saddled = false) {
  const amp = p.amp ?? 1;
  const ph = p.phase;
  const g = p.run ? HORSE_RUN : HORSE_GAIT;
  const beat = p.run ? RUN_BEATS : WALK_BEATS;
  const b = carriage(p, 23.5, -25.5);
  leg(c, b.at(21, -48.4), 21, hoof(ph + beat.farFore, g, amp), 24, 24.6, 1, 4.6);
  leg(c, b.at(-23, -53), -25, hoof(ph + beat.farHind, g, amp), 26.5, 28, -1, 5.6);
  c.save();
  c.translate(b.mid, b.drop);
  c.rotate(Math.atan(b.tilt));
  c.translate(-b.mid, 0);
  const nod = p.run ? Math.sin(TAU * (ph - 0.3)) * 3.4 : Math.sin(TAU * ph * 2 + 0.5) * 1.4 * amp;
  /** How far the head is down (a tired horse, standing): the neck's own. */
  const low = clamp(p.head ?? 0);
  // barrel
  c.beginPath();
  c.moveTo(-34, -68);
  c.bezierCurveTo(-30, -80, -15, -79, -2, -75);
  c.bezierCurveTo(8, -73, 16, -76, 24, -80);
  c.bezierCurveTo(34, -80, 39, -70, 38, -60);
  c.bezierCurveTo(36, -48, 27, -42, 14, -41);
  c.bezierCurveTo(2, -40, -14, -41, -25, -46);
  c.bezierCurveTo(-35, -51, -38, -58, -34, -68);
  c.closePath();
  ink(c);
  // neck and head
  // (galloping, the neck reaches forward and down; standing tired, it hangs)
  const poll: P2 = p.run ? [52, -91 + nod] : [lerp(44, 53, low), lerp(-99, -70, low) + nod];
  c.beginPath();
  c.moveTo(14, -79);
  c.quadraticCurveTo(lerp(28, 34, low), lerp(-92, -80, low), poll[0] - 4, poll[1] - 3);
  c.lineTo(poll[0] + 6, poll[1] + 10);
  c.quadraticCurveTo(lerp(44, 48, low), lerp(-70, -56, low), 36, -52);
  c.closePath();
  ink(c);
  limb(c, [poll[0] + 1, poll[1] + 4], p.run ? [poll[0] + 19, poll[1] + 19] : [poll[0] + lerp(13, 9, low), poll[1] + lerp(24, 26, low)], 7, 4.4);
  c.beginPath(); // ears
  c.moveTo(poll[0] - 3, poll[1] - 1);
  c.lineTo(poll[0] - 1, poll[1] - 9);
  c.lineTo(poll[0] + 3, poll[1] - 1);
  c.closePath();
  ink(c);
  // tail
  const sway = Math.sin(TAU * ph + 1) * 4 * amp + (p.tail ?? 0) * 6;
  c.beginPath();
  c.moveTo(-31, -74);
  if (p.run) {
    // a galloping horse's tail streams
    const fly = Math.sin(TAU * ph + 0.4) * 5;
    c.bezierCurveTo(-48, -80, -62, -74 + fly, -76, -62 + fly);
    c.bezierCurveTo(-60, -66 + fly, -44, -66, -30, -66);
  } else {
    c.bezierCurveTo(-46, -72, -46 + sway, -50, -42 + sway, -30);
    c.bezierCurveTo(-40 + sway, -46, -37, -60, -30, -66);
  }
  c.closePath();
  ink(c);
  // the rider: leg, back, head, hat. The seat moves with the horse's back.
  const sy = p.run ? 0 : nod * 0.4;
  if (mounted) {
    c.save();
    if (p.run) {
      // up out of the saddle and forward over the horse's neck
      c.translate(6, -78);
      c.rotate(0.44);
      c.translate(-2, 74);
    }
    limb(c, [1, -76 + sy], [8, -52 + sy], 5, 3.4);
    limb(c, [8, -52 + sy], [14, -49 + sy], 3, 2.4);
    c.beginPath();
    c.moveTo(-8, -77 + sy);
    c.quadraticCurveTo(-10, -102 + sy, -2, -110 + sy);
    c.lineTo(9, -109 + sy);
    c.quadraticCurveTo(12, -94 + sy, 8, -77 + sy);
    c.closePath();
    ink(c);
    limb(c, [5, -103 + sy], [18, -87 + sy], 3.2, 2.4);
    c.beginPath();
    c.arc(4.5, -115 + sy, 5.8, 0, TAU);
    ink(c);
    c.beginPath();
    c.ellipse(4.5, -120 + sy, 15, 2.4, -0.04, 0, TAU);
    ink(c);
    c.beginPath();
    c.roundRect(-1.6, -130 + sy, 12.2, 10.5, 4);
    ink(c);
    c.restore();
  } else if (saddled) {
    // an empty saddle: the horn in front, the cantle behind, a stirrup hanging, and the reins down
    c.beginPath();
    c.moveTo(-13, -78);
    c.quadraticCurveTo(-13, -88, -8, -89);
    c.quadraticCurveTo(-2, -82, 6, -83);
    c.quadraticCurveTo(9, -92, 12, -92);
    c.lineTo(13, -78);
    c.closePath();
    ink(c);
    limb(c, [1, -78], [2, -56], 1.3, 1.3);
    c.beginPath();
    c.roundRect(-2.5, -57, 9, 7, 2.5);
    ink(c);
    limb(c, [poll[0] + 10, poll[1] + 22], [poll[0] + 5 + sway * 0.5, poll[1] + 60], 0.7, 0.5);
  }
  c.restore();
  leg(c, b.at(26, -48.4), 26, hoof(ph + beat.nearFore, g, amp), 24, 24.6, 1, 5);
  leg(c, b.at(-28, -53), -30, hoof(ph + beat.nearHind, g, amp), 26.5, 28, -1, 6.2);
}

/**
 * A steer lying down, from the side, facing +x, on y = 0: the barrel on the ground, the legs
 * folded under it, the head up (`head` 0) or laid round on its flank, asleep (1). Fills.
 */
export function steerLying(c: Ctx, p: { head?: number; horn?: number }) {
  const h = clamp(p.head ?? 0);
  // barrel, settled on the ground
  c.beginPath();
  c.moveTo(-38, -6);
  c.bezierCurveTo(-42, -24, -32, -39, -10, -38);
  c.bezierCurveTo(4, -36, 14, -39, 24, -41);
  c.bezierCurveTo(36, -42, 42, -30, 40, -14);
  c.bezierCurveTo(39, -5, 34, 0, 26, 0);
  c.lineTo(-30, 0);
  c.bezierCurveTo(-35, 0, -37, -2, -38, -6);
  c.closePath();
  ink(c);
  // the fore legs folded in front, a hind foot showing
  limb(c, [30, -8], [46, -3], 5, 3.6);
  limb(c, [46, -3], [34, -1.5], 3.4, 2.8);
  limb(c, [-26, -6], [-6, -2.5], 6, 3.6);
  // neck and head
  const poll: P2 = [lerp(50, 44, h), lerp(-52, -20, h)];
  c.beginPath();
  c.moveTo(20, -40);
  c.quadraticCurveTo(lerp(36, 40, h), lerp(-50, -34, h), poll[0], poll[1] - 5);
  c.lineTo(poll[0] + 5, poll[1] + 9);
  c.quadraticCurveTo(44, -16, 34, -8);
  c.closePath();
  ink(c);
  const face = lerp(0.8, 1.5, h);
  limb(c, [poll[0] + 1, poll[1] + 3], [poll[0] + Math.sin(face) * 19, poll[1] + Math.cos(face) * 19 + 3], 7.2, 5);
  const hs = p.horn ?? 1;
  horn(c, [poll[0] + 2, poll[1] - 1], [poll[0] + 19 * hs, poll[1] - 2 * hs], [poll[0] + 30 * hs, poll[1] - 22 * hs], 2.6);
  horn(c, [poll[0] - 2, poll[1] - 1], [poll[0] - 16 * hs, poll[1] - 6 * hs], [poll[0] - 23 * hs, poll[1] - 26 * hs], 2.4);
  // tail, on the ground
  c.beginPath();
  c.ellipse(-44, -2, 9, 1.8, 0.1, 0, TAU);
  ink(c);
}

/**
 * The chuck wagon from the side, facing +x, wheels on y = 0: a box on four wheels under a
 * canvas cover, the cook's cupboard (the chuck box) standing at its tail, the cook on the seat,
 * the pole running forward to the team. About 170 long without the pole, 126 to the top of the
 * cover. Fills (and strokes the wheels) with the current fillStyle: it is only ever a shadow.
 */
export function wagonSide(c: Ctx) {
  c.strokeStyle = c.fillStyle;
  c.lineCap = 'round';
  // wheels: the hind pair larger, as a wagon's are
  for (const [x, r] of [
    [-46, 27],
    [42, 22],
  ]) {
    c.lineWidth = 4;
    c.beginPath();
    c.arc(x, -r, r - 2, 0, TAU);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI + 0.2;
      c.moveTo(x - Math.cos(a) * (r - 3), -r - Math.sin(a) * (r - 3));
      c.lineTo(x + Math.cos(a) * (r - 3), -r + Math.sin(a) * (r - 3));
    }
    c.stroke();
    c.beginPath();
    c.arc(x, -r, 4.5, 0, TAU);
    ink(c);
  }
  // the bed, and the chuck box at its tail
  c.beginPath();
  c.roundRect(-74, -66, 142, 26, 2);
  ink(c);
  c.beginPath();
  c.moveTo(-88, -40);
  c.lineTo(-88, -92);
  c.lineTo(-72, -98);
  c.lineTo(-72, -40);
  c.closePath();
  ink(c);
  // the cover, over its bows
  c.beginPath();
  c.moveTo(-72, -64);
  c.bezierCurveTo(-74, -106, -62, -126, -40, -126);
  c.lineTo(22, -126);
  c.bezierCurveTo(44, -126, 54, -108, 54, -64);
  c.closePath();
  ink(c);
  // the seat and the cook on it
  c.beginPath();
  c.roundRect(52, -78, 18, 14, 2);
  ink(c);
  c.beginPath();
  c.moveTo(56, -76);
  c.quadraticCurveTo(54, -100, 61, -106);
  c.lineTo(70, -105);
  c.quadraticCurveTo(73, -92, 70, -76);
  c.closePath();
  ink(c);
  c.beginPath();
  c.arc(65.5, -111, 5.6, 0, TAU);
  ink(c);
  c.beginPath();
  c.ellipse(65.5, -116, 14, 2.3, -0.04, 0, TAU);
  ink(c);
  c.beginPath();
  c.roundRect(59.8, -125.5, 11.6, 10, 4);
  ink(c);
  // the pole
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(60, -38);
  c.lineTo(214, -44);
  c.stroke();
}

// ------------------------------------------------------------------ from straight above

/** The outline of a steer's back from above (heading +x, about 100 long nose to tail-head). Path only. */
export function steerTopBody(c: Ctx) {
  c.beginPath();
  c.moveTo(-44, 0);
  c.bezierCurveTo(-45, -12, -38, -18, -24, -18.5);
  c.bezierCurveTo(-10, -21, 4, -20.5, 16, -17);
  c.bezierCurveTo(24, -14.5, 30, -10, 36, -8);
  c.lineTo(36, 8);
  c.bezierCurveTo(30, 10, 24, 14.5, 16, 17);
  c.bezierCurveTo(4, 20.5, -10, 21, -24, 18.5);
  c.bezierCurveTo(-38, 18, -45, 12, -44, 0);
  c.closePath();
}

/** Where the neck turns and where the tail hangs, on the back seen from above. */
export const STEER_NECK: P2 = [34, 0];
export const STEER_TAIL: P2 = [-43, 0];

/** Neck, head and ears from above, drawn about the neck's own origin (0,0), pointing +x. Fills. */
export function steerTopHead(c: Ctx) {
  c.beginPath();
  c.moveTo(-2, -8.4);
  c.bezierCurveTo(6, -8.8, 10, -8.2, 14, -7.6);
  c.bezierCurveTo(20, -7, 26, -5.6, 29, -3.6);
  c.quadraticCurveTo(31, 0, 29, 3.6);
  c.bezierCurveTo(26, 5.6, 20, 7, 14, 7.6);
  c.bezierCurveTo(10, 8.2, 6, 8.8, -2, 8.4);
  c.closePath();
  ink(c);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(8, s * 10.5, 2.4, 4.8, s * 0.5, 0, TAU);
    ink(c);
  }
}

/** The horns from above, about the neck's origin: straight out, then forward at the tips. Fills (and strokes too, if asked: see `drawSteerFar`). */
export function steerTopHorns(c: Ctx, hs = 1, stroke = false) {
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(9.5, s * 5);
    c.quadraticCurveTo(10, s * 28 * hs, 23, s * 46 * hs);
    c.quadraticCurveTo(16.5, s * 28 * hs, 16, s * 5);
    c.closePath();
    ink(c);
    if (stroke) c.stroke();
  }
}

/** A tail from above, about its own root (0,0), trailing -x. Fills. */
export function topTail(c: Ctx, length = 17, width = 1.4) {
  c.beginPath();
  c.moveTo(0, -width);
  c.quadraticCurveTo(-length * 0.5, -width * 0.6, -length, 0);
  c.quadraticCurveTo(-length * 0.5, width * 1.4, 0, width);
  c.closePath();
  ink(c);
}

/** A horse from above (heading +x, about 110 long), path only: body, neck and head as one outline. */
export function horseTopBody(c: Ctx) {
  c.beginPath();
  c.moveTo(-46, 0);
  c.bezierCurveTo(-47, -9, -40, -13, -28, -13);
  c.bezierCurveTo(-14, -13.5, 2, -13, 14, -11.5);
  c.bezierCurveTo(24, -10, 28, -6, 36, -5.2);
  c.bezierCurveTo(44, -4.8, 50, -5.6, 56, -4.4);
  c.bezierCurveTo(62, -3.4, 66, -2.4, 66, 0);
  c.bezierCurveTo(66, 2.4, 62, 3.4, 56, 4.4);
  c.bezierCurveTo(50, 5.6, 44, 4.8, 36, 5.2);
  c.bezierCurveTo(28, 6, 24, 10, 14, 11.5);
  c.bezierCurveTo(2, 13, -14, 13.5, -28, 13);
  c.bezierCurveTo(-40, 13, -47, 9, -46, 0);
  c.closePath();
}
export const HORSE_TAIL: P2 = [-45, 0];

/**
 * The chuck wagon from above, heading +x: the canvas cover, the chuck box at its tail, the seat
 * at its front, the wheels showing at its sides, the pole running forward. Colours are given:
 * the canvas (`cover`), the wood (`wood`), what the sun's far side leaves dark (`shade`).
 */
export function wagonTop(c: Ctx, cover: string, wood: string, shade: string) {
  c.lineCap = 'round';
  // the pole and the bar the team pulls on
  c.strokeStyle = wood;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(66, 0);
  c.lineTo(214, 0);
  c.moveTo(92, -20);
  c.lineTo(92, 20);
  c.stroke();
  // wheels
  c.fillStyle = shade;
  for (const [x, l] of [
    [-46, 34],
    [42, 28],
  ])
    for (const s of [-1, 1]) {
      c.beginPath();
      c.roundRect(x - l / 2, s * 33 - 3, l, 6, 3);
      ink(c);
    }
  // the bed, the chuck box, the seat
  c.fillStyle = wood;
  c.beginPath();
  c.roundRect(-88, -29, 158, 58, 3);
  ink(c);
  c.fillStyle = shade;
  c.beginPath();
  c.roundRect(-88, -29, 17, 58, 2);
  ink(c);
  // the cover: canvas over five bows
  c.fillStyle = cover;
  c.beginPath();
  c.roundRect(-72, -31, 126, 62, 9);
  ink(c);
  c.strokeStyle = 'rgba(120,70,50,0.28)';
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const x = -62 + i * 26.5;
    c.moveTo(x, -29);
    c.lineTo(x, 29);
  }
  c.stroke();
}

// ------------------------------------------------------------------ the model sheet

/** Every figure, large, through one stride: to judge the anatomy and the walk. */
export function sheet(c: Ctx, t = 0) {
  c.fillStyle = '#e9d3b4';
  c.fillRect(0, 0, 1600, 900);
  const ground = (y: number) => {
    c.fillStyle = 'rgba(42,20,32,0.25)';
    c.fillRect(0, y, 1600, 1);
  };
  // one steer walking across the sheet, a sixth of a stride between each drawing: the hooves
  // that are down stay on their marks
  ground(230);
  const L = strideOf(STEER_GAIT) * 2.3;
  for (let i = 0; i < 6; i++) {
    const ph = t + i / 6;
    c.save();
    c.translate(140 + i * 262 + (ph % 1) * 0, 230);
    c.scale(2.3, 2.3);
    c.fillStyle = '#2a1420';
    steerSide(c, { phase: ph, head: i === 5 ? 1 : 0 });
    c.restore();
  }
  // the same steer drawn over itself at twelve moments, moved on by what it walked: planted
  // hooves must land on top of each other
  ground(470);
  c.fillStyle = 'rgba(42,20,32,0.16)';
  for (let i = 0; i < 12; i++) {
    const ph = i / 24;
    c.save();
    c.translate(260 + ph * L, 470);
    c.scale(2.3, 2.3);
    steerSide(c, { phase: ph });
    c.restore();
  }
  c.fillStyle = '#2a1420';
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(820 + i * 290, 500);
    c.scale(1.9, 1.9);
    riderSide(c, { phase: t + i / 3 });
    c.restore();
  }
  ground(500);
  // standing
  ground(720);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(150 + i * 250, 720);
    c.scale(1.9, 1.9);
    c.fillStyle = '#2a1420';
    steerSide(c, { phase: 0.1, amp: 0, head: i * 0.5 });
    c.restore();
  }
  c.save();
  c.translate(930, 720);
  c.scale(1.7, 1.7);
  riderSide(c, { phase: 0, amp: 0 });
  c.restore();
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(1200 + i * 220, 650);
    c.scale(1.8, 1.8);
    c.fillStyle = '#7a3d22';
    steerTopBody(c);
    ink(c);
    c.translate(STEER_NECK[0], 0);
    c.rotate((i - 0.5) * 0.3);
    steerTopHead(c);
    c.fillStyle = '#f3e6cf';
    steerTopHorns(c, 1);
    c.restore();
  }
  c.save();
  c.translate(1300, 800);
  c.scale(1.8, 1.8);
  c.fillStyle = '#3a2418';
  horseTopBody(c);
  ink(c);
  c.restore();
}

/** The gallop, a sixth of a stride between each drawing; a steer lying down; a horse with an empty saddle. */
export function runSheet(c: Ctx) {
  c.fillStyle = '#e9d3b4';
  c.fillRect(0, 0, 1600, 900);
  c.fillStyle = 'rgba(42,20,32,0.25)';
  for (const y of [230, 520, 800]) c.fillRect(0, y, 1600, 1);
  c.fillStyle = '#2a1420';
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(150 + i * 262, 230);
    c.scale(2, 2);
    steerSide(c, { phase: i / 6, run: true, head: 0.2 });
    c.restore();
    c.save();
    c.translate(150 + i * 262, 520);
    c.scale(1.7, 1.7);
    riderSide(c, { phase: i / 6, run: true });
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(150 + i * 260, 800);
    c.scale(1.9, 1.9);
    steerLying(c, { head: i / 2 });
    c.restore();
  }
  c.save();
  c.translate(960, 800);
  c.scale(1.7, 1.7);
  riderSide(c, { phase: 0.2 }, false, true);
  c.restore();
  c.save();
  c.translate(1240, 800);
  c.scale(1.7, 1.7);
  riderSide(c, { phase: 0, amp: 0, head: 0.8 }, false, true);
  c.restore();
  c.save();
  c.translate(1480, 800);
  c.scale(1.7, 1.7);
  steerSide(c, { phase: 0.1, amp: 0 });
  c.restore();
}

/** Four moments of the walk, very large. */
export function closeup(c: Ctx, t = 0) {
  c.fillStyle = '#e9d3b4';
  c.fillRect(0, 0, 1600, 900);
  for (let i = 0; i < 8; i++) {
    c.save();
    c.translate(210 + (i % 4) * 395, 400 + Math.floor(i / 4) * 440);
    c.scale(3.4, 3.4);
    c.fillStyle = 'rgba(42,20,32,0.25)';
    c.fillRect(-60, 0, 120, 0.4);
    c.fillStyle = '#2a1420';
    if (t > 0.5) riderSide(c, { phase: i / 8 });
    else steerSide(c, { phase: i / 8 });
    c.restore();
  }
}
