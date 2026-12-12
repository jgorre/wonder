/**
 * The hero frame: one bank, done properly, to answer art direction v0 (docs/art-direction.md).
 * Each variant is a whole finished picture: the diorama lens in four moods, the cinematic
 * lens in two, and two ways of setting the caption.
 */
import type { Painter } from '../types';
import { paintBank } from './bank';
import { captionHaze, captionScrim } from './captions';
import { MOODS } from './moods';
import { paintStreet } from './street';

export interface HeroVariant {
  id: string;
  name: string;
  /** One line under the picture on the comparison page. */
  note: string;
  paint: Painter;
}

/** The shot is a ten-second living loop. */
export const HERO_SECONDS = 10;

export const HERO: HeroVariant[] = [
  ...(['night', 'golden', 'dusk', 'day'] as const).map((id) => ({
    id,
    name: `Diorama · ${MOODS[id].name}`,
    note: MOODS[id].blurb,
    paint: ((c, env) => paintBank(c, env, MOODS[id])) as Painter,
  })),
  ...(['night', 'dusk'] as const).map((id) => ({
    id: `street-${id}`,
    name: `Cinematic · ${MOODS[id].name}`,
    note: 'The same world from the far pavement: the same model, lights, people and moods, the bank whole on its street.',
    paint: ((c, env) => paintStreet(c, env, MOODS[id])) as Painter,
  })),
  {
    id: 'caption-a',
    name: 'Caption A · type on a soft scrim',
    note: 'Serif on the frame\'s own shadow, deepened into a long edgeless gradient. Placeholder words: they only describe the picture.',
    paint: (c, env) => paintBank(c, env, MOODS.golden, (c) => captionScrim(c, env.t, MOODS.golden)),
  },
  {
    id: 'caption-b',
    name: 'Caption B · type set in the haze',
    note: 'The alternative: a bank of the scene\'s own air in the out-of-focus corner, the type ranged left in the mood\'s ink.',
    paint: (c, env) => paintBank(c, env, MOODS.golden, (c) => captionHaze(c, env.t, MOODS.golden)),
  },
];
