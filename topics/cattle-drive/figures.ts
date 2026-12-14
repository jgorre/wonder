/**
 * Side-on figures: a longhorn, and a rider on a horse. Silhouettes only, with the low sun on
 * their edges and on the horns: no faces (art direction: people kept simple and abstract).
 *
 * Each figure is a set of paths around its own origin (the ground under its middle, facing
 * right), so the same shape serves three ways: standing on the plain as a silhouette, large as
 * the one steer with a price, and laid flat on the ground as the long shadow an animal casts
 * when the herd is seen from above (herd.ts).
 */
import { rgba, TAU, type Ctx } from '../../src/engine/draw';
import { glow } from '../../src/engine/house';

// ---------------------------------------------------------------- building shapes

type V = [number, number];

/**
 * A closed outline made of curves. Every outline is added to its path turning the same way,
 * whichever way it was written, so shapes that overlap inside one path never cut holes in
 * each other (a shadow is filled as one translucent shape).
 */
class Outline {
  private pts: V[] = [];
  private ctl: [V, V][] = [];
  constructor(x: number, y: number) {
    this.pts.push([x, y]);
  }
  c(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
    this.ctl.push([[ax, ay], [bx, by]]);
    this.pts.push([x, y]);
    return this;
  }
  l(x: number, y: number) {
    const [px, py] = this.pts[this.pts.length - 1];
    return this.c(px + (x - px) / 3, py + (y - py) / 3, px + ((x - px) * 2) / 3, py + ((y - py) * 2) / 3, x, y);
  }
  q(cx: number, cy: number, x: number, y: number) {
    const [px, py] = this.pts[this.pts.length - 1];
    return this.c(px + ((cx - px) * 2) / 3, py + ((cy - py) * 2) / 3, x + ((cx - x) * 2) / 3, y + ((cy - y) * 2) / 3, x, y);
  }
  into(p: Path2D) {
    const { pts, ctl } = this;
    // which way it turns: the controls count too (a thin shape's corners alone can mislead)
    const all: V[] = [pts[0]];
    ctl.forEach(([a, b], i) => all.push(a, b, pts[i + 1]));
    let area = 0;
    for (let i = 0; i < all.length; i++) {
      const [x0, y0] = all[i];
      const [x1, y1] = all[(i + 1) % all.length];
      area += x0 * y1 - x1 * y0;
    }
    if (area >= 0) {
      p.moveTo(pts[0][0], pts[0][1]);
      ctl.forEach(([a, b], i) => p.bezierCurveTo(a[0], a[1], b[0], b[1], pts[i + 1][0], pts[i + 1][1]));
    } else {
      const n = pts.length - 1;
      p.moveTo(pts[n][0], pts[n][1]);
      for (let i = n - 1; i >= 0; i--) p.bezierCurveTo(ctl[i][1][0], ctl[i][1][1], ctl[i][0][0], ctl[i][0][1], pts[i][0], pts[i][1]);
    }
    p.closePath();
  }
}

/** A limb: a tapered bar from one joint to the next, rounded at both. */
function limb(p: Path2D, x0: number, y0: number, w0: number, x1: number, y1: number, w1: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  p.moveTo(x0 - (nx * w0) / 2, y0 - (ny * w0) / 2);
  p.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
  p.lineTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
  p.lineTo(x0 + (nx * w0) / 2, y0 + (ny * w0) / 2);
  p.closePath();
  dot(p, x0, y0, w0 / 2);
  dot(p, x1, y1, w1 / 2);
}
function dot(p: Path2D, x: number, y: number, r: number) {
  p.moveTo(x + r, y);
  p.arc(x, y, r, 0, TAU);
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A value for `head` between its three poses: down (-1), level (0) and up (1). */
const pose3 = (head: number, down: number, level: number, up: number) => (head < 0 ? mix(level, down, -head) : mix(level, up, head));

export interface Figure {
  /** Everything dark: the silhouette, as one shape. */
  body: Path2D;
  /** The horns (a longhorn) or nothing: they catch the light, so they are drawn on their own. */
  horns: Path2D;
  /** The edges the low sun catches, to be stroked: back, neck and face. */
  rim: Path2D;
  /** Where the horn tips are, for a glint. */
  tips: V[];
  /** Where a rider's light is (a rider), or the middle of the back. */
  light: V;
}

/** A leg of a walking animal: where the hoof is on the ground cycle. */
function stride(phase: number, walk: number, reach: number, lift: number): V {
  return [Math.sin(phase) * reach * walk, -Math.max(0, Math.cos(phase)) * lift * walk];
}

// ---------------------------------------------------------------- the longhorn

export interface SteerPose {
  /** Where it is in its walk, in radians. */
  step?: number;
  /** 0 standing, 1 walking. */
  walk?: number;
  /** -1 grazing, 0 level, 1 raised. */
  head?: number;
  /** How wide its horns are: 1 is the usual. */
  horn?: number;
  /** -1..1: where its tail has swung to. */
  tail?: number;
}

/** A Texas longhorn from the side, about 60 long and 38 high at the shoulder, with horns to match. */
export function steer(pose: SteerPose = {}): Figure {
  const step = pose.step ?? 0;
  const walk = pose.walk ?? 0;
  const head = pose.head ?? 0;
  const hk = pose.horn ?? 1;
  const sw = pose.tail ?? 0;
  const body = new Path2D();
  const horns = new Path2D();
  const rim = new Path2D();

  // far legs first (all one silhouette), then near legs
  const legs: { fore: boolean; x: number; ph: number; thin: number }[] = [
    { fore: true, x: 20.4, ph: Math.PI * 1.5, thin: 0.8 },
    { fore: false, x: -17.4, ph: Math.PI, thin: 0.8 },
    { fore: true, x: 14.4, ph: Math.PI * 0.5, thin: 1 },
    { fore: false, x: -24.2, ph: 0, thin: 1 },
  ];
  for (const leg of legs) {
    const [sx, sy] = stride(step + leg.ph, walk, 6, 2.8);
    const hoof: V = [leg.x + sx, sy - 1.3];
    if (leg.fore) {
      // a straight fore leg: elbow, a knee that gives when the foot lifts, cannon, hoof
      const top: V = [leg.x + 0.4, -22];
      const knee: V = [(top[0] + hoof[0]) / 2 + 0.3 - sy * 1.0, (top[1] + hoof[1]) / 2 + 1.2];
      limb(body, top[0], top[1], 6.6 * leg.thin, knee[0], knee[1], 3.3 * leg.thin);
      limb(body, knee[0], knee[1], 3.2 * leg.thin, hoof[0] - 0.2, hoof[1] - 1.6, 2.5 * leg.thin);
    } else {
      // a hind leg: a broad thigh down to a hock that stands out behind, then straight to the hoof
      const top: V = [leg.x - 0.8, -25];
      const hock: V = [(top[0] + hoof[0]) / 2 - 3.1 + sy * 0.6, (top[1] + hoof[1]) / 2 + 1.4];
      limb(body, top[0], top[1], 10.6 * leg.thin, hock[0], hock[1], 3.9 * leg.thin);
      limb(body, hock[0], hock[1], 3.6 * leg.thin, hoof[0] - 0.3, hoof[1] - 1.6, 2.6 * leg.thin);
    }
    // the hoof: a small wedge, toe forward
    new Outline(hoof[0] - 1.5 * leg.thin, hoof[1] - 1.9).l(hoof[0] + 1.2 * leg.thin, hoof[1] - 1.9).l(hoof[0] + 2.6 * leg.thin, hoof[1] + 1.3).l(hoof[0] - 1.7 * leg.thin, hoof[1] + 1.3).into(body);
  }

  // the barrel: hip bones high behind, a back that dips a little, the shoulder's rise, a deep
  // chest low between the fore legs, and a belly that tucks up towards the flank
  new Outline(-30, -39)
    .c(-30.4, -41.6, -27, -42.2, -23, -41.3)
    .c(-15, -39.6, -6, -38.3, 2, -39)
    .c(6, -39.5, 9, -41.8, 13, -42)
    .c(18, -42, 22.8, -38, 23.2, -32)
    .c(23.6, -26, 22.4, -18.6, 17.5, -15.8)
    .c(12, -13.4, 4, -14.4, -4, -15.6)
    .c(-10, -16.5, -14.6, -18.8, -17.6, -21.2)
    .c(-21, -18.8, -26.4, -18.4, -29.6, -21.4)
    .c(-32.8, -24.4, -32.6, -33, -30, -39)
    .into(body);

  // neck and head. The head hangs from the poll; `head` carries the poll up, level or down to the grass.
  const P: V = [pose3(head, 33, 25.5, 24), pose3(head, -15.5, -45.6, -51.5)];
  const b = rad(pose3(head, 74, 50, 36));
  const d: V = [Math.cos(b), Math.sin(b)];
  const n: V = [d[1], -d[0]];
  const at = (along: number, out: number): V => [P[0] + d[0] * along + n[0] * out, P[1] + d[1] * along + n[1] * out];
  const HL = 15.6;
  const crown = at(-0.6, 1.2);
  const throat = at(5, -8.2);
  const low = Math.max(0, -head);
  // the neck: a thick wedge from the shoulder to the head, its top a crest, its underside a hanging dewlap
  new Outline(11.5, -41.9)
    .q((11.5 + crown[0]) / 2 + 1 + 3 * low, (-41.9 + crown[1]) / 2 - 2.6 + 3 * low, crown[0], crown[1])
    .l(throat[0], throat[1])
    .q((throat[0] + 21) / 2 + 2.6 - 4 * low, (throat[1] - 19) / 2 + 3.2, 20.6, -18.6)
    .l(12, -24)
    .into(body);
  // the head: long and narrow, wide at the brow, a blunt square muzzle
  const noseTop = at(HL - 1.2, 2.9);
  const noseTip = at(HL + 1.3, -0.4);
  const chin = at(HL - 0.4, -4.8);
  new Outline(crown[0], crown[1])
    .q(...at(HL * 0.45, 3.4), noseTop[0], noseTop[1])
    .q(noseTip[0] + n[0] * 1.9, noseTip[1] + n[1] * 1.9, noseTip[0], noseTip[1])
    .q(noseTip[0] - n[0] * 2.9, noseTip[1] - n[1] * 2.9, chin[0], chin[1])
    .q(...at(HL * 0.55, -6.6), throat[0], throat[1])
    .l(...at(-2.6, -4.4))
    .into(body);
  // an ear, under the horn
  new Outline(...at(0.2, -1)).q(...at(-3.4, 0.6), ...at(-6.8, -2.6)).q(...at(-3.4, -4), ...at(0.6, -3.6)).into(body);
  const neckTop: V = [(11.5 + crown[0]) / 2 + 1 + 3 * low, (-41.9 + crown[1]) / 2 - 2.6 + 3 * low];

  // the tail, with its tuft
  const t3 = sw * 3;
  new Outline(-30.2, -40.4)
    .c(-34.6, -37, -35.2 + sw * 1.2, -22, -34.6 + t3, -13)
    .c(-35.8 + t3, -9, -33.6 + t3, -4.6, -32.2 + t3, -5.8)
    .c(-31.4 + t3, -9, -32.8 + sw * 2.6, -14, -32.9 + sw * 2, -19)
    .c(-32.8 + sw, -26, -32.2, -33, -29.6, -38)
    .into(body);

  // the horns: out to both sides, level, thick at the root, and turned up at the tips
  const B: V = at(-0.2, 0.6);
  const tips: V[] = [];
  for (const dir of [1, -1]) {
    const span = (dir > 0 ? 22 : 20) * hk;
    const rise = 9.5 * (0.6 + 0.4 * hk);
    const tip: V = [B[0] + dir * span, B[1] - rise];
    tips.push(tip);
    new Outline(B[0], B[1] - 1.8)
      .c(B[0] + dir * span * 0.5, B[1] - 0.9, B[0] + dir * span * 0.97, B[1] - 0.6, tip[0], tip[1])
      .c(B[0] + dir * span * 0.84, B[1] + 2.6, B[0] + dir * span * 0.45, B[1] + 2.6, B[0], B[1] + 1.8)
      .into(horns);
  }

  // what the low sun catches: the line of the back, the neck, the face
  rim.moveTo(-28.6, -41.4);
  rim.bezierCurveTo(-27, -42.2, -25, -41.8, -23, -41.3);
  rim.bezierCurveTo(-15, -39.6, -6, -38.3, 2, -39);
  rim.bezierCurveTo(6, -39.5, 9, -41.8, 11.5, -41.9);
  rim.quadraticCurveTo(neckTop[0], neckTop[1], crown[0], crown[1]);
  rim.quadraticCurveTo(...at(HL * 0.45, 3.4), noseTop[0], noseTop[1]);

  return { body, horns, rim, tips, light: [-4, -38] };
}

// ---------------------------------------------------------------- the rider

export interface RiderPose {
  step?: number;
  walk?: number;
  /** The horse's head: -1 low, 0 easy, 1 up. */
  head?: number;
  tail?: number;
  /** Leave the rider off: a loose horse. */
  loose?: boolean;
}

/** A rider on a horse, from the side: about 64 long, 55 to the horse's back, 94 to the hat's crown. */
export function mounted(pose: RiderPose = {}): Figure {
  const step = pose.step ?? 0;
  const walk = pose.walk ?? 0;
  const head = pose.head ?? 0;
  const sw = pose.tail ?? 0;
  const body = new Path2D();
  const rim = new Path2D();

  const legs: { fore: boolean; x: number; ph: number; thin: number }[] = [
    { fore: true, x: 20.8, ph: Math.PI * 1.5, thin: 0.86 },
    { fore: false, x: -21.4, ph: Math.PI, thin: 0.86 },
    { fore: true, x: 17.6, ph: Math.PI * 0.5, thin: 1 },
    { fore: false, x: -25.6, ph: 0, thin: 1 },
  ];
  for (const leg of legs) {
    const [sx, sy] = stride(step + leg.ph, walk, 7.5, 3.6);
    const hoof: V = [leg.x + sx, sy - 1.5];
    if (leg.fore) {
      const top: V = [leg.x, -36];
      const knee: V = [(top[0] + hoof[0]) / 2 + 0.5 - sy * 1.2, (top[1] + hoof[1]) / 2 + 1];
      limb(body, top[0], top[1], 6.4 * leg.thin, knee[0], knee[1], 3.7 * leg.thin);
      limb(body, knee[0], knee[1], 3.5 * leg.thin, hoof[0] - 0.3, hoof[1] - 3.2, 2.6 * leg.thin);
      limb(body, hoof[0] - 0.3, hoof[1] - 3.2, 2.6 * leg.thin, hoof[0] + 0.3, hoof[1] - 1.2, 2.8 * leg.thin);
    } else {
      const top: V = [leg.x + 3.2, -40];
      const hock: V = [(top[0] + hoof[0]) / 2 - 4 + sy * 0.6, (top[1] + hoof[1]) / 2 + 2.4];
      limb(body, top[0], top[1], 10.8 * leg.thin, hock[0], hock[1], 4.1 * leg.thin);
      limb(body, hock[0], hock[1], 3.8 * leg.thin, hoof[0] - 0.3, hoof[1] - 3.2, 2.6 * leg.thin);
      limb(body, hoof[0] - 0.3, hoof[1] - 3.2, 2.6 * leg.thin, hoof[0] + 0.3, hoof[1] - 1.2, 2.8 * leg.thin);
    }
    new Outline(hoof[0] - 1.5 * leg.thin, hoof[1] - 1.6).l(hoof[0] + 1.5 * leg.thin, hoof[1] - 1.6).l(hoof[0] + 2.6 * leg.thin, hoof[1] + 1.5).l(hoof[0] - 1.7 * leg.thin, hoof[1] + 1.5).into(body);
  }

  new Outline(-30.5, -46)
    .c(-32.6, -52, -29, -56.3, -23, -55.7)
    .c(-15, -54.7, -7, -51.4, 1, -51.6)
    .c(6, -51.8, 9.5, -54.5, 13.5, -54.7)
    .c(19, -53.5, 24.2, -48.5, 23.8, -43)
    .c(23.4, -38.5, 19.5, -33.6, 13, -32.6)
    .c(4, -30.7, -8, -31.1, -16, -34.3)
    .c(-18.5, -35.3, -20.5, -35.1, -22, -33.9)
    .c(-27.5, -32.5, -32.5, -38, -31.7, -44)
    .l(-30.5, -46)
    .into(body);

  // neck and head: an arched neck, narrow at the throat; a long head
  const a = rad(pose3(head, -24, -47, -58));
  const len = 22;
  const P: V = [16 + len * Math.cos(a), -47 + len * Math.sin(a)];
  const b = rad(pose3(head, 74, 62, 50));
  const d: V = [Math.cos(b), Math.sin(b)];
  const n: V = [d[1], -d[0]];
  const at = (along: number, out: number): V => [P[0] + d[0] * along + n[0] * out, P[1] + d[1] * along + n[1] * out];
  const HL = 19;
  const poll = at(-2, 1);
  const throat = at(3, -6.4);
  const mid = (p: V, q: V, ox: number, oy: number): V => [(p[0] + q[0]) / 2 + ox, (p[1] + q[1]) / 2 + oy];
  const crest = mid([9, -54.4], poll, -2, -4.2);
  const under = mid(throat, [23.6, -43], 1.4, -1.4);
  new Outline(9, -54.4).q(crest[0], crest[1], poll[0], poll[1]).l(throat[0], throat[1]).q(under[0], under[1], 23.4, -40).l(11, -42).into(body);
  const noseTop = at(HL, 1.7);
  const noseTip = at(HL + 1.9, -0.6);
  const chin = at(HL - 0.2, -3);
  const jowl = at(6.4, -7.2);
  new Outline(poll[0], poll[1])
    .q(...at(HL * 0.45, 2.3), noseTop[0], noseTop[1])
    .q(noseTip[0] + n[0] * 1.2, noseTip[1] + n[1] * 1.2, noseTip[0], noseTip[1])
    .q(noseTip[0] - n[0] * 2.2, noseTip[1] - n[1] * 2.2, chin[0], chin[1])
    .q(...at(11.5, -3.2), jowl[0], jowl[1])
    .q(...at(4.2, -8.2), throat[0], throat[1])
    .l(...at(-2.8, -3.6))
    .into(body);
  // ears
  for (const off of [0, 1.9]) new Outline(...at(-2.8 + off, 0.4)).l(...at(-5 + off * 0.5, 5.2)).l(...at(-0.9 + off, 1.5)).into(body);

  // the tail
  const t3 = sw * 3.5;
  new Outline(-30, -51)
    .c(-37, -50, -40 + sw * 2, -38, -38.5 + t3, -22)
    .c(-38.7 + t3, -17.4, -35.7 + t3, -15.4, -34.2 + t3, -19)
    .c(-33 + sw * 2, -28, -32.6, -38, -30.6, -44)
    .into(body);

  rim.moveTo(-27, -56);
  rim.bezierCurveTo(-18, -55.2, -13, -53.6, -8.5, -52);
  rim.moveTo(9, -54.4);
  rim.quadraticCurveTo(crest[0], crest[1], poll[0], poll[1]);
  rim.quadraticCurveTo(...at(HL * 0.45, 2.3), noseTop[0], noseTop[1]);

  if (!pose.loose) {
    // the rider: leg, body, arm, head, hat. A simple upright shape; no face.
    const bob = Math.sin(step * 2) * 0.5 * walk;
    const y = (v: number) => v + bob;
    limb(body, -2, y(-57), 6.4, 7.6, y(-48.6), 5);
    limb(body, 7.6, y(-48.6), 4.6, 6.2, y(-37), 3.4);
    limb(body, 5.6, y(-36), 3.6, 11, y(-35), 2.4);
    new Outline(-6.2, y(-56))
      .c(-7.8, y(-64), -7, y(-72), -4.6, y(-77.2))
      .c(-3.4, y(-79.8), 3.8, y(-80), 5.2, y(-77.2))
      .c(6.8, y(-71), 6, y(-63), 4.6, y(-55.4))
      .l(-6.2, y(-56))
      .into(body);
    limb(body, 1, y(-75.4), 4, 5.4, y(-65.4), 3.2);
    limb(body, 5.4, y(-65.4), 3.1, 12.2, y(-61), 2.5);
    limb(body, 0.2, y(-79), 3.4, 0.9, y(-81.6), 3.4);
    dot(body, 1.2, y(-83.6), 3.9);
    // the hat: a wide brim, curled at the sides, and a tall creased crown
    new Outline(-10, y(-87))
      .c(-5.6, y(-84.6), 7.8, y(-84.4), 12.8, y(-87.6))
      .c(8, y(-86.6), 4.4, y(-86.9), 1.4, y(-86.9))
      .c(-2.6, y(-86.9), -6.2, y(-86.6), -10, y(-87))
      .into(body);
    new Outline(-4.2, y(-86.2))
      .c(-5, y(-91), -3.8, y(-94.2), -1, y(-93.6))
      .c(0.6, y(-93), 2.4, y(-94.6), 4.6, y(-93.4))
      .c(6.6, y(-92), 6.4, y(-88.6), 6.4, y(-86.2))
      .l(-4.2, y(-86.2))
      .into(body);
    rim.moveTo(-9.8, y(-87.2));
    rim.bezierCurveTo(-5.6, y(-84.9), 7.8, y(-84.7), 12.6, y(-87.8));
    rim.moveTo(5.4, y(-77));
    rim.bezierCurveTo(7, y(-71), 6.4, y(-64), 5.2, y(-58));
  }
  return { body, horns: new Path2D(), rim, tips: [], light: [1, -74] };
}

// ---------------------------------------------------------------- cached poses

const STEPS = 12;
const steers = new Map<string, Figure>();
/** A longhorn in one of a small set of poses (cached): the nearest to what is asked for. */
export function steerPose(pose: SteerPose = {}): Figure {
  const walk = (pose.walk ?? 0) > 0.5 ? 1 : 0;
  const step = walk ? ((Math.round(((pose.step ?? 0) / TAU) * STEPS) % STEPS) + STEPS) % STEPS : 0;
  const head = Math.round((pose.head ?? 0) * 3) / 3;
  const horn = Math.round((pose.horn ?? 1) * 5) / 5;
  const tail = walk ? 0 : Math.round((pose.tail ?? 0) * 3) / 3;
  const key = `${walk}|${step}|${head}|${horn}|${tail}`;
  let f = steers.get(key);
  if (!f) steers.set(key, (f = steer({ walk, step: (step / STEPS) * TAU, head, horn, tail })));
  return f;
}
const riders = new Map<string, Figure>();
export function mountedPose(pose: RiderPose = {}): Figure {
  const walk = (pose.walk ?? 0) > 0.5 ? 1 : 0;
  const step = walk ? ((Math.round(((pose.step ?? 0) / TAU) * STEPS) % STEPS) + STEPS) % STEPS : 0;
  const head = Math.round((pose.head ?? 0) * 3) / 3;
  const tail = walk ? 0 : Math.round((pose.tail ?? 0) * 4) / 4;
  const key = `${walk}|${step}|${head}|${tail}|${pose.loose ? 1 : 0}`;
  let f = riders.get(key);
  if (!f) riders.set(key, (f = mounted({ walk, step: (step / STEPS) * TAU, head, tail, loose: pose.loose })));
  return f;
}

// ---------------------------------------------------------------- drawing one

export interface FigureLook {
  /** The silhouette's own dark. */
  fill: string;
  /** The colour of the low sun on its edges, how strongly (0 for none), and how wide on the stage. */
  rim?: string;
  rimA?: number;
  rimW?: number;
  /** The horns, and how much they glow. */
  horn?: string;
  glint?: number;
  /** Facing left. */
  flip?: boolean;
  /** Squash it upright (a camera looking down sees less of its height). */
  tall?: number;
}

/** Draw a figure standing on (x, y), `s` stage units to one of its own. */
export function drawFigure(c: Ctx, f: Figure, x: number, y: number, s: number, look: FigureLook) {
  c.save();
  c.translate(x, y);
  c.scale(look.flip ? -s : s, s * (look.tall ?? 1));
  c.fillStyle = look.fill;
  c.fill(f.body);
  if (look.rim && (look.rimA ?? 1) > 0.01) {
    c.strokeStyle = rgba(look.rim, look.rimA ?? 1);
    c.lineWidth = Math.max(0.9, (look.rimW ?? 1.1) / s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(f.rim);
  }
  if (look.horn) {
    c.fillStyle = look.horn;
    c.fill(f.horns);
  }
  c.restore();
  if (look.horn && (look.glint ?? 0) > 0.01) {
    for (const [tx, ty] of f.tips) glow(c, x + (look.flip ? -tx : tx) * s, y + ty * s * (look.tall ?? 1), 9 * s, look.rim ?? look.horn, look.glint!);
  }
}

// ---------------------------------------------------------------- the animatic's figures (Chapters 2 to 5)

/** A longhorn from the side, as the animatic's shots ask for it. `step` swings its legs. */
export function longhorn(c: Ctx, x: number, y: number, s: number, fill: string, rim: string, _fat = 0.5, step = 0, horn = '#F2DCC0') {
  drawFigure(c, steerPose({ walk: 1, step }), x, y, s, { fill, rim, rimA: 0.8, horn });
}

/** A rider on a horse, from the side, facing right, as the animatic's shots ask for it. */
export function horseman(c: Ctx, x: number, y: number, s: number, fill: string, rim: string, step = 0, _hat = 1, _slight = 1) {
  drawFigure(c, mountedPose({ walk: 1, step }), x, y, s, { fill, rim, rimA: 0.8 });
}

export interface Person {
  /** Height relative to the usual. */
  h: number;
  /** Shoulders relative to the usual. */
  w: number;
  /** Hat: brim width and crown height. */
  brim: number;
  crown: number;
  /** The colour their light is. */
  light: string;
}

/** A standing person: hat, head, body, legs. No face. */
export function person(c: Ctx, x: number, y: number, s: number, p: Person, fill: string, rim: string, rimA = 0.8) {
  c.save();
  c.translate(x, y);
  c.scale(s * p.w, s * p.h);
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(-9, -52, 7, 52, 3);
  c.roundRect(2, -52, 7, 52, 3);
  c.fill();
  c.beginPath();
  c.roundRect(-13, -100, 26, 52, 8);
  c.fill();
  c.beginPath();
  c.arc(0, -110, 9, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(0, -117, 10 + p.brim, 2.6, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.roundRect(-7, -117 - p.crown, 14, p.crown, 4);
  c.fill();
  c.strokeStyle = rgba(rim, rimA);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(13, -94);
  c.lineTo(13, -52);
  c.moveTo(9, -4);
  c.lineTo(9, -48);
  c.stroke();
  c.beginPath();
  c.arc(0, -110, 9, -1.2, 0.9);
  c.stroke();
  c.restore();
}
