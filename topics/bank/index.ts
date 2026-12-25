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
 * bank: in production. Chapter 1 is produced in the chip film's style, in green (look.ts,
 * scenes/kit.ts, scenes/symbols.ts, scenes/ch1/). Chapters 2 to 5 are still the storyboard
 * animatic (parts.ts: plain white lines on dark grey), renumbered to the current script, as
 * placeholders until each is produced. The ending card (5.7) is the engine's. It has no card
 * on the Question Wall yet, so it is reached by its address: #/bank/1.1
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5 },
  voice: clipsOf(manifest, clips),
};
