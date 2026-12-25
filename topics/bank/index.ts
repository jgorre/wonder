import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { ch5 } from './scenes/ch5';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * bank: Chapters 1 to 3 are produced (light.ts: solid light and threads of light in a dark
 * green night). Chapters 4 and 5 are still the storyboard animatic (parts.ts: plain white lines
 * on dark grey), numbered to the current script, as placeholders until each is produced. Both
 * keep time with clock.ts. The ending card (5.7) is the engine's. It has no card on the
 * Question Wall yet, so it is reached by its address: #/bank/1.1
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5 },
  voice: clipsOf(manifest, clips),
};
