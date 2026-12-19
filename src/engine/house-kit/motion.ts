/**
 * How things come and go in the house style: never all at once, and never on a snap. Plain
 * functions of the shot's clock, so any moment can be frozen and photographed.
 */
import type { Frame } from '../canvas';
import { clamp, ease, seg, type Ease } from '../draw';

/** 0 → 1 → 0 across a..b, with soft ends: something that comes and goes. Source: chip-v3 scenes/kit.ts. */
export const pulse = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b)) ** 2;

/** Up over `rise` seconds from `a`, and down again over `fall` seconds before `b`. Source: chip-v3 scenes/kit.ts. */
export const during = (t: number, a: number, b: number, rise = 0.5, fall = rise) => seg(t, a, a + rise, ease.io) * (1 - seg(t, b - fall, b, ease.io));

/**
 * Lead the eye: things wake outwards from where the eye already is. `d` is how far this one
 * is from that place, in its own units (slits, racks, cards); it starts `step` seconds later
 * for each unit and takes `rise` seconds to arrive.
 * Source: pilot 1.2, the building waking from where the light went in (0.062, 0.38); pilot
 * 1.7, the stations opening from the middle (0.06, 0.75); the homepage wall, the cards coming
 * up one after another (src/home/wall.ts: 0.16, 1.2, ease.sine).
 */
export const outward = (t: number, from: number, d: number, step = 0.062, rise = 0.38, e: Ease = ease.out) => seg(t, from + d * step, from + d * step + rise, e);

/**
 * The crest of that wave as it passes one of them: for a moment it burns brighter than it
 * will rest. Add it to the thing's own light.
 * Source: pilot 1.2 (s12.ts).
 */
export const crest = (t: number, from: number, d: number, step = 0.062, len = 0.75) => Math.sin(Math.PI * seg(t, from + d * step, from + d * step + len) ** 0.55) ** 2;

/**
 * Lead the eye the other way: everything but the one that matters goes dim, the far ones
 * first, so the light does the pointing before the camera moves. `near` is 1 beside the one
 * that matters and 0 far from it; the answer is how bright this one still is.
 * Source: pilot 1.3, every slit but the one the camera is heading for (s13.ts).
 */
export const letGoOfOthers = (t: number, from: number, near: number, floor = 0.1) => 1 - (1 - floor) * seg(t, from + 0.45 * clamp(near) - 0.1, from + 0.45 * clamp(near) + 0.5, ease.io);

/** Something a viewer moves, and the picture's own, eased copy of it. */
export interface Followed {
  shown: number;
  film: number;
}
export const followed = (at = 0): Followed => ({ shown: at, film: -1 });
/**
 * A touch moment's picture follows the viewer's hand: a jump of the handle is a quick glide
 * of the picture. `rate` is how quick (18 for a slider, 9 for a zoom). A frozen frame is
 * exactly where the hand is.
 * Source: chip-v3 4.4 (ch4/s43.ts), 5.4 (ch5/s53.ts), 6.4 (ch6/s62.ts).
 */
export function follow(s: Followed, to: number, f: Frame, rate = 18): number {
  const dt = f.live && s.film >= 0 ? clamp(f.film - s.film, 0, 0.1) : 1;
  s.film = f.film;
  s.shown += (to - s.shown) * (1 - Math.exp(-dt * rate));
  return s.shown;
}

/** How awake something is, 0..1, and how fast that is changing. */
export interface Spring {
  v: number;
  speed: number;
}
export const asleep = (): Spring => ({ v: 0, speed: 0 });
/**
 * Asleep and awake: a living scene loops very gently at all times and comes fully alive
 * under the pointer (BIBLE.md, "The homepage"). This is the dial between the two, a
 * critically damped spring: it leaves slowly, arrives slowly, and can turn round half way.
 * Step it once a frame with the frame's seconds; scale a scene's work, light and pace by `v`.
 * Source: the homepage wall, every card (src/home/wall.ts, `step`); what a scene does with
 * it: the chip's card (topics/chip-v3/tile.ts).
 */
export function springTo(s: Spring, to: number, dt: number): number {
  s.speed += ((to - s.v) * 49 - s.speed * 14) * dt;
  s.v = clamp(s.v + s.speed * dt);
  return s.v;
}
