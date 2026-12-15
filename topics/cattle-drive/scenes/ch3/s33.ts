/**
 * 3.3: slowly, on purpose. Low over the herd, where every animal throws its whole side view
 * along the ground: they ease to a dawdle, spread a little, and one after another the heads go
 * down into the grass. In the shadows they can be seen to graze as they walk. And the days go
 * by over them: each afternoon the shadows grow long, the light goes, and it is morning again.
 * It goes on for as long as the viewer cares to watch.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import type { Beast } from '../../herd/herd';
import { CATTLE } from '../../look';
import { PACE } from '../ch1/s11';
import { TRAIL_SUN } from '../ch1/s17';
import { calm, finish } from '../ch2/drive';
import { carried, paintLead, standing, stepped, type Mount } from './lead';
import { GOLD } from './s31';
import { T33 } from './when';

const at = T33.at;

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

/** A day: how long one takes to go by, and when the first night falls ("…miles a day"). */
const DAY = 4.6;
const NIGHT1 = at(0, 0.56);
/** Where in its day the light is: 0 the middle of the night, 1 the next. The first day is already well on when the shot opens. */
const dayAt = (life: number) => {
  const x = (life - NIGHT1) / DAY + 1;
  return x < 0.4 ? 0.4 : x - Math.floor(x);
};
/** The film's own shadows: how dark they lie on lit ground (as the herd's renderer has it). */
const SHADE = 0.62;

/** How far the herd spreads to graze, and how long it takes over it. */
const SPREAD = { from: 1.12, to: 1.6, takes: 13 };

/** When each head goes down: one after another, through the first seconds. */
const headDown = (b: Beast, life: number) => seg(life, 0.5 + b.r * 3.4, 1.5 + b.r * 3.4, ease.io);

export function paint33(c: Ctx, f: Frame, m: Mount) {
  const { t, life } = f;
  const here = standing(f, m);
  const day = dayAt(life);
  // through the afternoon the shadows lengthen and swing round as the sun goes down along the horizon
  const low = day > 0.3 ? seg(day, 0.4, 0.97, ease.quadIn) : 0;
  // the light goes at the day's end, and comes back with the morning: as slowly as it went
  const dark = day > 0.5 ? seg(day, 0.66, 1, ease.sine) : 1 - seg(day, 0, 0.3, ease.sine);
  // (and with the sun gone there are no shadows: they go out with it, and are back with it)
  const sun = 1 - dark ** 2;
  const su = clamp(life / SPREAD.takes);
  const L = paintLead(c, f, {
    at: here,
    going: {
      time: here.time,
      trip: carried(3) + ON + lost(life),
      stroll: stepped(3) + lost(life),
      pace: paceAt(life),
      wide: lerp(SPREAD.from, SPREAD.to, calm(su)),
      spreading: su < 1 ? ((SPREAD.to - SPREAD.from) * (Math.PI / 2) * Math.sin(Math.PI * su)) / SPREAD.takes : 0,
    },
    // over the herd, behind its leaders, with room below it for the shadows: closer, very slowly, the whole time
    cam: { s: here.front + carried(3) + ON + lost(life) - 2900, side: -200, S: lerp(0.36, 0.4, seg(t, 0, T33.seconds, calm)), py: 330 },
    cast: () => [1, 1],
    gold: () => GOLD,
    graze: (b) => headDown(b, life),
    shadows: { bearing: TRAIL_SUN.bearing + 0.34 * low, stretch: lerp(2.4, 6.2, low) },
    shade: SHADE * sun,
    dust: 0.5,
  });
  // evening: the land goes red, then plum, then dark
  if (dark > 0.003) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = Math.min(1, dark * 1.2);
    c.fillStyle = '#a8506e';
    c.fillRect(0, 0, 1600, 900);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.6 * dark ** 1.8;
    c.fillStyle = CATTLE.dark;
    c.fillRect(0, 0, 1600, 900);
    c.restore();
  }
  finish(c, f, L);
}
