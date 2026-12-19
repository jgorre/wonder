/**
 * 1.7: nobody builds this alone. The map's light goes out, the chip comes back to the middle
 * of the frame, and divides into five stations on a faint chain: the five chapters ahead.
 * On the last sentence a light runs the chain from idea to answer, and each station drops a
 * light into its marker in the bar below, where it stays for the rest of the film.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { circle, ease, legible, lerp, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze, rrect, SANS, tag, throughCamera } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { STATION_NAMES } from '../../parts';
import { airAt, chapterAir, CHIP, CX, spark } from '../../look';
import type { Beat } from '../../../../src/engine/captions';
import { handover, waiting } from '../kit';
import { picture16, roll16, rollAt, SLOT, T16 } from './s16';
import { script, timing } from './timing';

/** How long a station's light takes to fall into its chapter marker. */
const FALL = 0.95;
/** When things happen, in seconds. */
const FLOW = {
  seconds: 21.6,
  cues: [0.2, 4.2, 9.15, 15.7],
  beats: undefined as Beat[] | undefined,
  /** The map goes out and the chip comes back to the middle. */
  back: [0.35, 2.3],
  /** The chip divides: five lights run out along the chain and open into stations. */
  split: [4.3, 6.0],
  open: 5.35,
  /** Each station has its moment, in turn. */
  turns: [6.4, 15.0],
  /** A light runs the chain; each station drops one into its chapter marker. */
  run: [16.3, 19.0],
};
/** The same, in beats: each sentence, then what it sets off. */
const BEATS: typeof FLOW = (() => {
  const b = script('1.7');
  b.move(0.4); // the map, blazing, and the rack
  b.say(); // "No single company can make a chip like this all by itself."
  const back = b.move(2.3); // the map goes out; the chip comes back to the middle
  b.say(); // "Every step is done by a different company that specialises in that one thing."
  const split = b.move(1.9); // the chip divides into five stations
  b.say(); // "And some steps are so hard that only one company in the world has ever managed to pull them off."
  const turns = b.move(3.1); // and each has its moment
  b.say(); // "So let's go through the process of making an AI chip, one step at a time."
  const run = b.move(2.2); // a light runs the chain
  b.move(FALL + 2.0); // and each station's light falls into its chapter marker
  return { seconds: b.now, cues: b.beats.map((s) => s.at), beats: b.beats, back: [back + 0.1, back + 2.05], split: [split, split + 1.6], open: split + 1.0, turns: [turns, turns + 2.6], run: [run + 0.2, run + 2.2] };
})();
export const T17 = () => timing(FLOW, BEATS);
/** When each station's light sets off for its chapter marker, and when it lands. */
export const drop = (i: number) => reach(i) + 0.1;
export const lands = (i: number) => drop(i) + FALL - 0.08;

/** The five stations are chapters 2 to 6. */
export const STATIONS = [1, 2, 3, 4, 5];
const XS = [320, 560, 800, 1040, 1280];
const Y = 292;
const R = 54;
/** Where the chain sits, for the later shots that bring it back. */
export const CHAIN = { xs: XS, y: Y, r: R };
const HOME = { x: CX, y: Y, size: 200 };
/** When the running light reaches station `i`. */
export const reach = (i: number) => lerp(T17().run[0], T17().run[1], i / (XS.length - 1));

/**
 * While the shot waits, the light goes on running the chain, from idea to answer, and each
 * station burns up as it passes and settles back to its rest. The light comes out of nothing
 * at the first station and goes to nothing at the last, so the next run is simply the next.
 * (The lights in the chapter markers below stay where they fell.)
 */
const AGAIN = { from: 0.5, lead: 0.25, run: 2.6, period: 4.9, heat: 0.6 };
const wait = waiting();
/** How long 1.7 had waited when the viewer moved on: 2.1 cuts in on this chain, and the running light dies away there. */
const run17 = handover<number>();
/** The run going on `w` seconds into the wait: how far along the light is (0..1; outside that, none), and how far it has lit station `i`. */
function again(w: number) {
  const u = w > AGAIN.from ? (w - AGAIN.from) % AGAIN.period : -1;
  const at = (i: number) => AGAIN.lead + (AGAIN.run * i) / (XS.length - 1);
  return {
    ran: u < 0 ? -1 : (u - AGAIN.lead) / AGAIN.run,
    heat: (i: number) => (u < 0 ? 0 : seg(u, at(i) - 0.12, at(i) + 0.1) * (1 - seg(u, at(i) + 0.3, at(i) + 1.5))),
    named: (i: number) => (u < 0 ? 0 : seg(u, at(i) - 0.1, at(i) + 0.05) * (1 - seg(u, at(i) + 0.25, at(i) + 0.42))),
  };
}
/** The light that runs the chain, `ran` of the way along. */
function runner(c: Ctx, ran: number, a = 1, from = XS[0], to = XS[4]) {
  if (ran > 0 && ran < 1) spark(c, lerp(from, to, ran), Y, 0.55, a * Math.sin(Math.PI * ran) ** 0.4);
}
/** True while 1.7 itself is painting its chain (any other shot that paints it may be taking it over from 1.7). */
let own = false;

const hairline = (c: Ctx, a: number, w = 1.4) => {
  c.strokeStyle = rgba(CHIP.pale, a);
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
};

/** Each station's sign: a few hairlines, drawn around (0, 0). */
export const GLYPHS: ((c: Ctx) => void)[] = [
  // the blueprint: a sheet with lines on it
  (c) => {
    rrect(c, -21, -16, 42, 32, 3);
    c.stroke();
    c.beginPath();
    for (const [y, w] of [[-6, 13], [1, 13], [8, 7]]) {
      c.moveTo(-13, y);
      c.lineTo(-13 + w * 2, y);
    }
    c.stroke();
  },
  // the ingredients: a disc, and grains above it
  (c) => {
    c.beginPath();
    c.ellipse(0, 9, 23, 8, 0, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = c.strokeStyle;
    for (const [x, y] of [[-11, -10], [0, -17], [10, -9], [-1, -5]]) {
      circle(c, x, y, 1.9);
      c.fill();
    }
  },
  // the machine: a box, and the light inside it
  (c) => {
    rrect(c, -23, -15, 46, 30, 3);
    c.stroke();
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.moveTo(Math.cos(a) * 3.5, Math.sin(a) * 3.5);
      c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
    }
    c.stroke();
  },
  // the factory: a saw-tooth roof
  (c) => {
    c.beginPath();
    c.moveTo(-23, 16);
    c.lineTo(-23, -3);
    c.lineTo(-9, -15);
    c.lineTo(-9, -3);
    c.lineTo(5, -15);
    c.lineTo(5, -3);
    c.lineTo(19, -15);
    c.lineTo(19, 16);
    c.closePath();
    c.stroke();
  },
  // not just one chip: a chip, and the stack beside it
  (c) => {
    rrect(c, -22, -9, 23, 23, 2.5);
    c.stroke();
    rrect(c, -15.5, -2.5, 10, 10, 1);
    c.stroke();
    for (const y of [-12, -4.5, 3, 10.5]) {
      rrect(c, 8, y, 14, 4.5, 1);
      c.stroke();
    }
  },
];

/**
 * The chain of five stations. `out` runs the lights from the middle to their places, `open`
 * turns each into a station, `heat(i)` is how brightly each burns just now (0 at rest).
 * `named(i)` is how far each is named where there is only room for one name at a time.
 */
export function chain(c: Ctx, f: Frame, out: number, open: (i: number) => number, heat: (i: number) => number, named: (i: number) => number = heat) {
  if (out <= 0) return;
  const x = (i: number) => lerp(CX, XS[i], out);
  // (cut to from 1.7 while its light was running the chain again: here the run dies away, and does not vanish)
  const was = own ? null : run17.take(f);
  const dying = was ? 1 - seg(f.life, 0.05, 1.1, ease.io) : 0;
  const more = dying > 0 ? again(was! + f.life) : null;
  // the chain itself: faint, and lost towards its ends
  const line = c.createLinearGradient(x(0) - 90, 0, x(4) + 90, 0);
  line.addColorStop(0, rgba(CHIP.line, 0));
  line.addColorStop(0.12, rgba(CHIP.line, 0.5));
  line.addColorStop(0.88, rgba(CHIP.line, 0.5));
  line.addColorStop(1, rgba(CHIP.line, 0));
  c.strokeStyle = line;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(x(0) - 90 * out, Y);
  c.lineTo(x(4) + 90 * out, Y);
  c.stroke();

  const size = legible(14.5, f, 10.5);
  // On a small screen the names are too wide to sit side by side: every other one drops a
  // line. On a phone held upright even that is too wide, so each station is named only
  // while it is the one alight.
  const stagger = size > 20;
  const oneAtATime = size > 30;
  XS.forEach((_, i) => {
    const o = open(i);
    const h = more ? Math.max(heat(i), Math.min(1, heat(i) + AGAIN.heat * more.heat(i) * dying)) : heat(i);
    const px = x(i);
    // the light it is made of
    haze(c, px, Y, R * 2.6, R * 2.6, CHIP.violet, (0.2 + 0.3 * h) * (0.4 + 0.6 * o));
    glow(c, px, Y, lerp(26, R * 1.5, o), CHIP.blue, lerp(0.9, 0.3 + 0.35 * h, o));
    if (o < 1) glow(c, px, Y, 16, CHIP.hot, 1 - o);
    if (o <= 0) return;
    // the station: a dark disc with a ring of light
    const r = R * lerp(0.2, 1, ease.out(o));
    c.fillStyle = rgba('#0B0C30', 0.9 * o);
    circle(c, px, Y, r);
    c.fill();
    c.save();
    c.shadowColor = rgba(CHIP.violet, 0.9);
    c.shadowBlur = (10 + 16 * h) * f.k;
    hairline(c, (0.62 + 0.38 * h) * o, 1.5 + 0.7 * h);
    circle(c, px, Y, r);
    c.stroke();
    c.restore();
    // its sign
    const g = seg(o, 0.45, 1);
    if (g > 0) {
      c.save();
      c.translate(px, Y);
      hairline(c, (0.72 + 0.28 * h) * g, 1.5);
      GLYPHS[i](c);
      c.restore();
    }
    const name = STATION_NAMES[i];
    if (oneAtATime) {
      c.font = `600 ${size}px ${SANS}`;
      const half = (c.measureText(name.toUpperCase()).width + size * 0.23 * name.length) / 2 + 30;
      tag(c, name, Math.min(1600 - half, Math.max(half, px)), Y + R + 34 + size * 0.4, CHIP.ink, named(i) * g, 'center', size);
    } else {
      tag(c, name, px, Y + R + 34 + size * 0.4 + (stagger && i % 2 ? size * 1.5 : 0), h > 0.5 ? CHIP.ink : CHIP.pale, (0.7 + 0.3 * h) * g, 'center', size);
    }
  });
  if (more) runner(c, more.ran, dying, x(0), x(4));
}

export function paint17(c: Ctx, f: Frame, anchors: () => { x: number; y: number }[]) {
  const { t } = f;
  const T = T17();
  const back = seg(t, T.back[0], T.back[1], ease.io);
  // (the chip is whole until it divides: reduced motion's still is taken just before it does)
  const fold = seg(t, T.split[0] - 0.02, T.split[0] + 0.5, ease.in);
  const split = seg(t, T.split[0] + 0.35, T.split[1], ease.io);
  const air = chapterAir(11);
  const at = airAt(f, lerp(0.5, LOW, seg(t, T.back[0] - 0.15, T.back[0] + 1.85, ease.io)), 1);
  const ran = seg(t, T.run[0], T.run[1]);
  const w = wait(f);
  run17.leave(f, w);
  const more = again(w);
  // (1.6's waves of work on the map, if the viewer moved on while they rolled: they die away as the map goes out)
  const rolled = roll16.take(f);
  const roll = rolled ? { ...rollAt(rolled + f.life), a: rollAt(rolled).a * (1 - seg(f.life, 0, 1.2, ease.io)) } : undefined;

  camera(c, f.film, () => {
    air.behind(c, at);
    if (fold < 1) {
      // 1.6's last frame, undone: the map goes out, the rack lets go of the chip
      picture16(c, f, T16().seconds, {
        drain: seg(t, T.back[0] - 0.1, T.back[0] + 1.35, ease.io),
        unrack: seg(t, T.back[0] - 0.1, T.back[0] + 0.75, ease.io),
        chipAt: [lerp(SLOT.x, HOME.x, back), lerp(SLOT.y, HOME.y, back), lerp(SLOT.size, HOME.size, back) * (1 - 0.86 * fold)],
        detail: lerp(0, 1, seg(back, 0.3, 1)) * (1 - fold),
        roll,
      });
    }
    if (fold > 0) {
      own = true;
      chain(
        c,
        f,
        split,
        (i) => seg(t, T.open + 0.06 * Math.abs(i - 2), T.open + 0.75 + 0.06 * Math.abs(i - 2)),
        (i) => {
          const turn = lerp(T.turns[0], T.turns[1], i / XS.length);
          const mine = (T.turns[1] - T.turns[0]) / XS.length;
          const lit = Math.sin(Math.PI * seg(t, turn - 0.15, turn + mine + 0.25)) ** 2;
          const passed = seg(t, reach(i) - 0.12, reach(i) + 0.1) * (1 - 0.65 * seg(t, reach(i) + 0.3, reach(i) + 1.5));
          return Math.max(lit * 0.9, passed + AGAIN.heat * more.heat(i));
        },
        (i) => {
          const turn = lerp(T.turns[0], T.turns[1], i / XS.length);
          const mine = (T.turns[1] - T.turns[0]) / XS.length;
          const lit = seg(t, turn, turn + 0.15) * (1 - seg(t, turn + mine - 0.1, turn + mine + 0.05));
          const passed = seg(t, reach(i) - 0.1, reach(i) + 0.05) * (1 - seg(t, reach(i) + 0.25, reach(i) + 0.42));
          return Math.max(lit, passed, more.named(i));
        },
      );
      own = false;
      // the chip, at the moment it becomes five lights
      if (fold < 1.001 && split < 0.25) glow(c, CX, Y, 60, CHIP.hot, fold * (1 - seg(split, 0, 0.25)));
    }
    // "from idea to answer": a light runs the chain
    if (ran > 0 && ran < 1) spark(c, lerp(XS[0], XS[4], ran), Y, 0.55, Math.sin(Math.PI * ran) ** 0.4);
    // and, while the shot waits, again
    runner(c, more.ran);
    air.over(c, at);
  });

  // Each station drops a light into its chapter marker. These leave the breathing camera's
  // picture and land on real elements below it, so they are painted in plain stage space.
  const to = anchors();
  XS.forEach((sx, i) => {
    const u = seg(t, drop(i), drop(i) + FALL);
    if (u <= 0 || u >= 1 || !to[i]) return;
    const [x0, y0] = throughCamera(f.film, sx, Y + R);
    const e = ease.in(u);
    const x = lerp(x0, to[i].x, ease.io(u));
    const y = lerp(y0, to[i].y, e);
    const a = Math.min(1, u * 6);
    glow(c, x, y, lerp(34, 16, u), CHIP.violet, 0.7 * a);
    glow(c, x, y, lerp(12, 7, u), CHIP.hot, a);
  });
  air.grain(c, at);
}
