/**
 * The first motion test (art direction v1): pilot shots 2.4 and 6.3 as real shots.
 *
 * This is a topic like any other, so the two shots go through the engine's normal pipeline:
 * the player mounts them, times the words, steps them under reduced motion, and the flash and
 * performance checks can open them. It is hidden and left out of the production build.
 *
 *   #/v1-motion/2.4   #/v1-motion/6.3      play them
 *   #/spike?shot=motion                    both, beside Lumen's 4.5
 *   npm run check:flash v1-motion          npm run check:perf -- v1-motion
 *
 * The words and Screen lines are the pilot's own, taken from its content file (which the
 * script check holds to topics/ai-chip/03-script.md), never retyped here.
 */
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import './motion.css';
import { content as pilot } from '../../../topics/ai-chip/content';
import type { Scene, ShotContent, Topic } from '../../engine/types';
import { paint24, paint63, T24, T63 } from './frames';

export const MOTION_SLUG = 'v1-motion';
export const MOTION_SHOTS = [
  { id: '2.4', name: 'Pilot 2.4', note: 'The geniuses work one at a time. Then the army fires.', seconds: T24.seconds },
  { id: '6.3', name: 'Pilot 6.3', note: 'The towers rise floor by floor. Then data pours into the chip.', seconds: T63.seconds },
];

const fromPilot = (id: string): ShotContent => {
  const shot = pilot.chapters.flatMap((c) => c.shots).find((s) => s.id === id)!;
  return { id, words: shot.words, screen: shot.screen };
};

const scene24: Scene = (ctx) => {
  ctx.paint((c, f) => paint24(c, { k: f.k, t: f.t, life: f.life }), { seconds: T24.seconds, ambient: true });
  T24.cues.forEach((at, i) => ctx.cue(i, at));
};
const scene63: Scene = (ctx) => {
  ctx.paint((c, f) => paint63(c, { k: f.k, t: f.t, life: f.life }), { seconds: T63.seconds, ambient: true });
  T63.cues.forEach((at, i) => ctx.cue(i, at));
};

export const motionTest: Topic = {
  content: {
    slug: MOTION_SLUG,
    title: 'v1 motion test',
    question: 'Does art direction v1 hold up when it moves?',
    lastChecked: '',
    hidden: true,
    chapters: [{ title: 'Two shots from the pilot', shots: [fromPilot('2.4'), fromPilot('6.3')] }],
  },
  scenes: { '2.4': scene24, '6.3': scene63 },
};
