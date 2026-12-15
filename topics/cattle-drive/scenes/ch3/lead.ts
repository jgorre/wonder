/**
 * Chapter 3's picture of the drive: the herd goes wherever its leaders go.
 *
 * It is Chapter 2's herd (the same animals, hands and dust: ../ch2/drive.ts), and it walks on
 * from where Chapter 2 left it. What is new is the ground under it. Chapter 2's herd follows a
 * trail that is simply there. Here the trail is whatever the leaders have walked (`courseFrom`):
 * it is the old trail as far as the place they had reached when the chapter began, and from
 * there on it is theirs. They turn off it (3.1), are turned again by the point riders (3.2),
 * and every animal behind them comes to the same places and turns there too: nothing in the
 * herd is steered but its front.
 *
 * Where everything is still follows from the time alone: the herd's own clock, and how far
 * ahead of it the chapter has let the herd run (`Going`; see when.ts).
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, lerp, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { HORSE_GAIT, STEER_GAIT, strideOf } from '../../herd/anatomy';
import { lens, see, type Lens } from '../../herd/camera';
import { along, place, type Beast, type Placed, type Trail } from '../../herd/herd';
import { paintHerd, type View } from '../../herd/render';
import { PACE } from '../ch1/s11';
import { TRAIL_SUN } from '../ch1/s17';
import { FRONT0, driveTime, dustOver, theDrive, type Hand } from '../ch2/drive';
import { LAPSE1, LAPSE2, LEAD1, LEAD2, T31, T32 } from './when';

const DEG = Math.PI / 180;

// ------------------------------------------------------------------ the course the leaders lay

/** The way the old trail runs, taken as a whole. */
const MEAN = Math.atan(0.11);
/**
 * The leaders turn away from the sun (down the picture: an animal walking at the sun throws no
 * shadow to speak of, and this film is drawn in shadows): at least this far round from the way
 * they were going, and to a heading between these two.
 */
const VEER = 42 * DEG;
const AWAY: [number, number] = [-50 * DEG, -30 * DEG];
/** How far along their course a turn takes. */
const ARC = 1900;
/** Where the riders leave them heading: back the way the drive was going, and a little past. */
const BACK = 6 * DEG;

export interface Course {
  trail: Trail;
}

const courses = new Map<string, Course>();
/**
 * The course of a herd whose leaders were `sA` along the old trail when Chapter 3 began, and
 * (once the riders have come back) `sB` along their own course when 3.2 began. Wherever on the
 * winding trail the viewer's own pace has brought the herd, the turn is a turn.
 */
export function courseFrom(sA: number, sB: number | null): Course {
  const key = `${sA.toFixed(1)}|${sB === null ? '' : sB.toFixed(1)}`;
  const had = courses.get(key);
  if (had) return had;
  const base = theDrive().trail;
  const gap = base.gap;
  const iA = Math.round(sA / gap);
  const pts = base.pts.slice(0, iA + 1);
  const h0 = pts[iA].a;
  const hA = clamp(h0 - VEER, AWAY[0], AWAY[1]);
  const hB = MEAN + BACK;
  const smoother = (u: number) => {
    const x = clamp(u);
    return x * x * x * (x * (6 * x - 15) + 10);
  };
  let { x, z } = pts[iA];
  const startB = sB === null ? Infinity : sB + LEAD2 - iA * gap;
  for (let n = 1; n <= 6000; n++) {
    const d = n * gap;
    let a = h0 + (hA - h0) * smoother((d - LEAD1) / ARC);
    a += (hB - hA) * smoother((d - startB) / ARC);
    // (on the straight the leaders still wander a little, as cattle do)
    const on = d - LEAD1 - ARC;
    if (on > 0) a += 0.055 * Math.sin(on / 2300) + 0.03 * Math.sin(on / 900 + 1);
    x += Math.cos(a) * gap;
    z += Math.sin(a) * gap;
    pts.push({ x, z, a });
  }
  const made: Course = { trail: { pts, gap, length: (pts.length - 1) * gap } };
  if (courses.size > 8) courses.clear();
  courses.set(key, made);
  return made;
}

// ------------------------------------------------------------------ where the chapter stands

/**
 * The herd's clock at the moments that fix its course: when 3.1 began, and when 3.2 did. They
 * are set as the film plays (a viewer may sit as long as they like between shots, and the herd
 * walks on meanwhile). A frame frozen to be looked at takes the film as played straight through.
 */
const story: { a?: number; b?: number } = {};
/** For looking at a frozen frame from further along the old trail (the herd of someone who took longer over Chapter 2): seconds. */
export const frozen = { ahead: typeof location === 'undefined' ? 0 : Number(new URLSearchParams(location.search).get('ahead') ?? 0) };

/** A shot of this chapter, each time it is put on the screen. */
export interface Mount {
  shot: 1 | 2 | 3;
  began?: number;
}
/** Call as a shot is put on the screen. */
export function mount(shot: 1 | 2 | 3): Mount {
  if (shot === 1) story.a = story.b = undefined;
  if (shot === 2) story.b = undefined;
  return { shot };
}

/** How the herd is travelling at a moment. */
export interface Going {
  /** The herd's own clock, seconds: what its walk, its dust and its idle motion run on. */
  time: number;
  /** How far the chapter has carried it beyond what it has walked in that time. */
  trip: number;
  /** How much more ground its legs have covered than a steady walk would have: less (3.3: it dawdles), or some of `trip` (see `Lapse.stepped`). */
  stroll: number;
  /** Its pace now, units a second. */
  pace: number;
  /** How wide it has spread: 1 as it travels. And how fast it is spreading, a second. */
  wide: number;
  spreading?: number;
}

export interface Standing {
  course: Course;
  /** The herd's clock now, and what it was when this shot began. */
  time: number;
  began: number;
  /** Where the leaders would be on the course by now at a walk, with nothing added. */
  front: number;
}

/** Where the chapter stands at this frame of shot `m`. */
export function standing(f: Frame, m: Mount): Standing {
  const before = m.shot === 1 ? 0 : m.shot === 2 ? T31.seconds : T31.seconds + T32.seconds;
  let time: number;
  let a: number;
  let b: number;
  let began: number;
  if (f.live) {
    time = driveTime(f);
    began = m.began ??= time - f.life;
    if (m.shot === 1) story.a = began;
    if (m.shot === 2) story.b = began;
    b = story.b ??= began - (m.shot === 3 ? T32.seconds : 0);
    a = story.a ??= b - T31.seconds;
  } else {
    a = frozen.ahead;
    b = a + T31.seconds;
    began = a + before;
    time = began + f.t;
  }
  const sA = FRONT0 + PACE * a;
  const course = m.shot === 1 ? courseFrom(sA, null) : courseFrom(sA, FRONT0 + PACE * b + LAPSE1.total);
  return { course, time, began, front: FRONT0 + PACE * time };
}
/** How far the herd has been carried ahead by the shots before this one, and how much of that its legs have covered. */
export const carried = (shot: 1 | 2 | 3) => (shot === 1 ? 0 : shot === 2 ? LAPSE1.total : LAPSE1.total + LAPSE2.total);
export const stepped = (shot: 1 | 2 | 3) => (shot === 1 ? 0 : shot === 2 ? LAPSE1.steppedInAll : LAPSE1.steppedInAll + LAPSE2.steppedInAll);

// ------------------------------------------------------------------ everyone, at one moment

/** A rider or a leader put a little out of its place by a shot: how far along and across, and how fast each is changing. */
export interface Nudge {
  s: number;
  off: number;
  vs: number;
  voff: number;
  /** How much more ground it has covered than it would have at the herd's walk (its legs keep step with this). Not given: as far as it is out of its place. */
  walked?: number;
}

const STEER_STRIDE = strideOf(STEER_GAIT);
const HORSE_STRIDE = strideOf(HORSE_GAIT);

/**
 * Where each of the herd is on the course. As `place` in ../../herd/herd.ts has it, but the
 * ground covered and the steps taken are counted apart: while the herd's clock runs ahead it
 * covers the ground of many minutes, and its animals go on stepping at a walk.
 */
function placeOn(course: Trail, beasts: Beast[], g: Going, out: Placed[], nudged?: Map<Beast, Nudge>) {
  const t = g.time;
  const gone = PACE * t + g.trip;
  const walked = PACE * t + g.stroll;
  const spreading = g.spreading ?? 0;
  for (let i = 0; i < beasts.length; i++) {
    const b = beasts[i];
    const dr = b.drift[0] * (Math.sin(b.drift[1] * t + b.drift[2]) - Math.sin(b.drift[2]));
    let s = b.s0 + gone + dr;
    let o = b.off * g.wide + b.sway[0] * Math.sin(b.sway[1] * t + b.sway[2]);
    let ds = g.pace + b.drift[0] * b.drift[1] * Math.cos(b.drift[1] * t + b.drift[2]);
    let dout = b.sway[0] * b.sway[1] * Math.cos(b.sway[1] * t + b.sway[2]) + b.off * spreading;
    let more = 0;
    const n = nudged?.get(b);
    if (n) {
      s += n.s;
      o += n.off;
      ds += n.vs;
      dout += n.voff;
      more = n.walked ?? Math.hypot(n.s, n.off);
    }
    const p = along(course, s);
    const q = (out[i] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    q.b = b;
    q.x = p.x - Math.sin(p.a) * o;
    q.z = p.z + Math.cos(p.a) * o;
    // (it faces the way it is going, and it is always going forward: a horse that falls back is one that walks more slowly)
    q.a = p.a + Math.atan2(dout, Math.max(12, ds));
    q.phase = b.phase0 + (walked + dr + more) / ((b.kind === 'steer' ? STEER_STRIDE : HORSE_STRIDE) * b.scale);
  }
}

// ------------------------------------------------------------------ one frame of it

export interface LeadFrame {
  at: Standing;
  going: Going;
  /** The camera: the point of the course it looks at, how far to the sun's side of it, and how large. */
  cam: { s: number; side: number; S: number; py?: number };
  /** The hands who ride with the herd (point, swing, flank, drag): [there, lit], each 0..1. Not given: nobody. */
  cast?: (h: Hand) => [number, number];
  /** Everyone and everything else on the drive (the boss, the wagon, the spare horses), 0..1: only as they leave, at the chapter's start. */
  others?: number;
  /** The gold on each of the leaders, 0..1 and a little over. */
  gold?: (i: number) => number;
  dust?: number;
  nudged?: Map<Beast, Nudge>;
  /** How far the frame's light has gone over from the middle of the picture to the leaders, 0..1. */
  follow?: number;
  shadows?: View['cast'];
  /** How dark the shadows are (the film's own, if not given): they go with the sun. */
  shade?: number;
  graze?: View['graze'];
  /** Grass on the land, 0..1, worn where the herd has come over it: from `from` behind the leaders up to `to` behind them, `half` to each side of its way. */
  grass?: { a: number; from: number; to: number; half: number };
}

const placed: Placed[] = [];
const WITH_HERD = new Set<Hand['role']>(['point', 'swing', 'flank', 'drag']);
const PY = 338;

/** Paint the herd on its leaders' course. Returns the lens it was seen through; call `finish` (../ch2/drive.ts) when the shot has set what it wants over it. */
export function paintLead(c: Ctx, f: Frame, o: LeadFrame): Lens {
  const d = theDrive();
  const [cattle, ...rest] = d.herds;
  const others = o.others ?? 0;
  for (const h of d.hands) {
    const [show, light] = WITH_HERD.has(h.role) ? (o.cast?.(h) ?? [0, 0]) : [others, 1];
    h.beast.show = show;
    h.beast.light = h.role === 'cook' ? show * light : light;
  }
  for (const b of d.team) b.show = others;
  for (const b of d.spares) b.show = others;
  d.leaders.forEach((b, i) => (b.light = o.gold?.(i) ?? 0));

  const { trail } = o.at.course;
  placeOn(trail, cattle.beasts, o.going, placed, o.nudged);
  let n = cattle.beasts.length;
  // (the wagon and the spare horses are only ever seen leaving, before the herd has left the old trail: they keep to it)
  if (others > 0.003) for (const h of rest) for (const b of h.beasts) placed[n] = place(h, b, o.going.time, placed[n++]);
  placed.length = n;

  const p = along(trail, o.cam.s);
  const L = lens({ tx: p.x, tz: p.z + o.cam.side, elev: Math.PI / 2, S: o.cam.S, k: 1 / 9000, px: 800, py: o.cam.py ?? PY });
  const front = o.at.front + o.going.trip;
  const lead = leadersAt(L);
  const follow = o.follow ?? 0;
  paintHerd(c, f, L, placed, {
    sun: TRAIL_SUN,
    time: o.going.time,
    f0: 1040,
    far: true,
    focus: [lerp(800, lead[0], follow), lerp(330, lead[1], follow)],
    cloud: dustOver(trail, front, o.going.time, o.dust ?? 1, o.cam.S),
    cast: o.shadows,
    shadow: o.shade,
    graze: o.graze,
    meadow: o.grass && { a: o.grass.a, worn: { line: wayOf(trail, front - o.grass.from, front - o.grass.to), half: o.grass.half, a: 1 } },
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  // (the leaders' gold is this chapter's alone: Chapter 2's herd has none)
  for (const b of d.leaders) b.light = 0;
  return L;
}

const way: [number, number][] = [];
/** The herd's way over the ground, from `s0` along its course to `s1`, as a line of points. */
function wayOf(trail: Trail, s0: number, s1: number): [number, number][] {
  let n = 0;
  for (let i = 0; i <= 40; i++) {
    const p = along(trail, lerp(s0, s1, i / 40));
    const q = (way[n++] ??= [0, 0]);
    q[0] = p.x;
    q[1] = p.z;
  }
  way.length = n;
  return way;
}

/** Where a hand who rides with the herd is on the stage (the rider's hat). */
export function spotOf(L: Lens, h: Hand): [number, number] {
  const p = placed[h.index];
  const s = see(L, p.x, 118, p.z);
  return [s.x, s.y];
}

let leaderAt: number[] | null = null;
/** Where the leaders are on the stage: the middle of them. */
export function leadersAt(L: Lens): [number, number] {
  const d = theDrive();
  leaderAt ??= d.leaders.map((b) => d.herds[0].beasts.indexOf(b));
  let x = 0;
  let z = 0;
  for (const i of leaderAt) {
    x += placed[i].x;
    z += placed[i].z;
  }
  const s = see(L, x / leaderAt.length, 58, z / leaderAt.length);
  return [s.x, s.y];
}

/**
 * The leaders' light as it is seen from high up, where five lit animals are a few pixels: one
 * soft gold light at the head of the herd, that can be found at a glance from a mile above it.
 * `a` is how much of it there is; it gives way to the leaders' own pools of light as the camera
 * comes down to them.
 */
export function headLight(c: Ctx, L: Lens, a: number) {
  if (a <= 0.003) return;
  const high = 1 - clamp((L.S - 0.085) / 0.09);
  for (const i of leaderAt!) {
    const s = see(L, placed[i].x, 58, placed[i].z, HEAD);
    glow(c, s.x, s.y, 26 + 210 * L.S, '#FFBE5C', Math.min(1, a * (0.1 + 0.12 * high)));
    glow(c, s.x, s.y, 7.5, '#FFE7B4', Math.min(1, a * 0.55 * high));
  }
}
const HEAD = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };
