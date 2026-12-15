/**
 * 3.3: slowly, on purpose. Low over the herd, where every animal throws its whole side view
 * along the ground: they ease to a dawdle, spread a little, and one after another the heads go
 * down into the grass. In the shadows they can be seen to graze as they walk. And the days go
 * by over them: each afternoon the shadows grow long, the light goes, and it is morning again.
 * It goes on for as long as the viewer cares to watch.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, mixHex, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import type { Beast } from '../../herd/herd';
import { CATTLE } from '../../look';
import { PACE } from '../ch1/s11';
import { TRAIL_SUN } from '../ch1/s17';
import { calm, finish, theDrive } from '../ch2/drive';
import { carried, paintLead, spotOf, standing, stepped, type Mount } from './lead';
import { GOLD } from './s31';
import { T33 } from './when';

/** How slowly it goes once it has settled to grazing: a share of the pace it travels at. */
const DAWDLE = 0.42;
/**
 * Days have gone by since 3.2: the herd is this much further along the course its leaders were
 * turned onto, with both bends behind it, out of the picture.
 */
const ON = 4200;
/** The herd eases down to that, from the shot's start: how long it takes. */
const EASING = 4.2;
/** How much less ground it has covered than a herd at the walk, `life` seconds in. */
const lost = (life: number) => {
  const x = Math.min(EASING, Math.max(0, life));
  // (the pace falls evenly to its new one, then stays there)
  return -PACE * (1 - DAWDLE) * ((x * x) / (2 * EASING) + Math.max(0, life - EASING));
};
const paceAt = (life: number) => PACE * lerp(1, DAWDLE, clamp(life / EASING));

/**
 * A day, as the light tells it. It goes by slowly: the shot's own length is one long afternoon,
 * and whoever stays sees the night through and the morning come. (Jordan, 2026-12-15: the first
 * cut turned a day over in under five seconds, and it read as an effect. Time is slow.)
 *
 * The seconds of one day, from the middle of the afternoon:
 */
const DAY = {
  /** The shot opens this far into it. */
  opens: 1.5,
  /** The sun goes down: the shadows grow long and swing round with it. */
  lengthen: [3, 16],
  /** The land warms, reddens and goes to plum. */
  dusk: [9, 20.5],
  /** With the sun gone the shadows go out. */
  shadowsOut: [14, 18.5],
  /** First light: the plum lifts as slowly as it came. */
  dawn: [24.5, 34],
  /** The sun is up, on the other side of the sky: long shadows again, and they shorten all morning. */
  shadowsIn: [27, 31],
  shorten: [28.5, 41],
  length: 44,
} as const;
/** How far the evening's shadows swing round, and where the morning's begin: radians from the film's own sun. */
const EVENING = 0.34;
const MORNING = -0.46;
/** A shadow's length for each unit of height: by day (the film's own), and with the sun on the horizon. */
const SHORT = 2.4;
const LONG = 6.6;

/** The light at a moment of the shot. */
function lightAt(life: number) {
  const x = (life + DAY.opens) % DAY.length;
  const span = (r: readonly [number, number], e = ease.sine) => seg(x, r[0], r[1], e);
  const morning = x >= DAY.dawn[0];
  // how low the sun is, 0..1: it sinks all afternoon, and climbs all morning
  const low = morning ? 1 - span(DAY.shorten) : span(DAY.lengthen, (u) => ease.sine(u) ** 1.25);
  const dark = morning ? 1 - span(DAY.dawn) : span(DAY.dusk);
  const shadows = morning ? span(DAY.shadowsIn) : 1 - span(DAY.shadowsOut);
  return {
    dark,
    shadows,
    cast: { bearing: TRAIL_SUN.bearing + (morning ? MORNING : EVENING) * low, stretch: lerp(SHORT, LONG, low) },
  };
}
/** The film's own shadows: how dark they lie on lit ground (as the herd's renderer has it). */
const SHADE = 0.62;

/** How far the herd spreads to graze, and how long it takes over it. */
const SPREAD = { from: 1.12, to: 1.6, takes: 13 };

/** When each head goes down: one after another, through the first seconds. */
const headDown = (b: Beast, life: number) => seg(life, 0.5 + b.r * 3.4, 1.5 + b.r * 3.4, ease.io);

export function paint33(c: Ctx, f: Frame, m: Mount) {
  const { t, life } = f;
  const here = standing(f, m);
  const light = lightAt(life);
  const su = clamp(life / SPREAD.takes);
  const wide = lerp(SPREAD.from, SPREAD.to, calm(su));
  const L = paintLead(c, f, {
    at: here,
    going: {
      time: here.time,
      trip: carried(3) + ON + lost(life),
      stroll: stepped(3) + lost(life),
      pace: paceAt(life),
      wide,
      spreading: su < 1 ? ((SPREAD.to - SPREAD.from) * (Math.PI / 2) * Math.sin(Math.PI * su)) / SPREAD.takes : 0,
    },
    // over the herd, behind its leaders, with room below it for the shadows: closer, very slowly, the whole time
    cam: { s: here.front + carried(3) + ON + lost(life) - 2900, side: -200, S: lerp(0.36, 0.4, seg(t, 0, T33.seconds, calm)), py: 330 },
    cast: () => [1, 1],
    gold: () => GOLD,
    graze: (b) => headDown(b, life),
    shadows: light.cast,
    shade: SHADE * light.shadows,
    dust: 0.3,
    // good grass, and the herd's way worn through it
    grass: { a: 1, from: 7600, to: 300, half: 300 * wide },
  });
  // evening: the land goes red, then plum; and it never goes black (there is a moon, and the eye gets used to the dark)
  const { dark } = light;
  if (dark > 0.003) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = Math.min(1, dark * 1.15);
    c.fillStyle = mixHex('#c8686a', '#6a4a86', dark ** 1.6);
    c.fillRect(0, 0, 1600, 900);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.42 * dark ** 2;
    c.fillStyle = CATTLE.dark;
    c.fillRect(0, 0, 1600, 900);
    c.restore();
    // and as it goes, the riders' lights come out
    const d = theDrive();
    for (const h of d.hands) {
      if (h.role !== 'swing' && h.role !== 'flank') continue;
      const [x, y] = spotOf(L, h);
      if (x < -60 || x > 1660) continue;
      glow(c, x, y, 54, CATTLE.gold, 0.5 * dark);
      glow(c, x, y, 9, CATTLE.hot, 0.95 * dark);
    }
  }
  finish(c, f, L);
}
