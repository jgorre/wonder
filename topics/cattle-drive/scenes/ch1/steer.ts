/**
 * The one steer of Chapter 1: the animal whose price the chapter is about. Side-on against the
 * light, as the herd is: a dark body, the edges the light catches, a long shadow. Standing,
 * alive (its tail swings, now and then it lowers its head).
 */
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { steerSide } from '../../herd/anatomy';
import { steerAgainstLight } from '../../herd/render';
import { CATTLE } from '../../look';

/** How it stands at this moment of the film's clock. `seed` sets two of them apart. */
export function standing(life: number, seed = 0) {
  const t = life + seed * 7.3;
  // every so often its head goes down a little and comes back
  const nod = Math.sin(Math.PI * seg((t % 9.5) / 9.5, 0.55, 0.9, ease.io)) ** 2;
  return {
    phase: 0.1,
    amp: 0,
    head: 0.06 + 0.2 * nod + 0.02 * Math.sin(t * 0.9),
    horn: 1.12,
    tail: 0.75 * Math.sin(t * 1.7) * (0.55 + 0.45 * Math.sin(t * 0.31)),
  };
}

/**
 * The steer standing at the origin (its feet on y = 0, facing right), `size` times the herd's
 * own scale. `light` 0..1 is how much light is behind it: the light is what it is worth. Its
 * shadow lies long on the ground, towards us and to the right, when `shadow` is given (how
 * dark, 0..1).
 */
export function standingSteer(c: Ctx, size: number, life: number, o: { light?: number; shadow?: number; seed?: number } = {}) {
  const pose = standing(life, o.seed ?? 0);
  c.save();
  c.scale(size, size);
  if ((o.shadow ?? 0) > 0) {
    c.save();
    c.globalAlpha *= o.shadow!;
    // the side view, laid along the light on the ground
    c.transform(1, 0, -1.25, -0.2, 0, 0);
    c.fillStyle = CATTLE.bg0;
    steerSide(c, pose);
    c.restore();
  }
  steerAgainstLight(c, o.light ?? 0.4, pose);
  c.restore();
}
