import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import { tile } from './tile';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { ch5 } from './scenes/ch5';
import { ch6 } from './scenes/ch6';
import { ch7 } from './scenes/ch7';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * chip-v3: the film of topics/chip/03-script-v3.md, in production (flow step 6). Chapter 1 is
 * the pilot's gold-standard art, fitted to script v3; Chapters 2 to 7 are painted in the same
 * house style (scenes/chN). The voice is still the Kokoro scratch voice. The ending card (7.5)
 * is the engine's. Its card on the Question Wall, and the hand-off from it into 1.1, are in tile.ts.
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7 },
  voice: clipsOf(manifest, clips),
  tile,
};
