import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { scenes as blank } from './scenes/skeleton';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * cattle-drive, in production (flow step 6) in the "Long shadows" look (look.ts, concepts/).
 * Chapters 1 to 4 are built (scenes/ch1.ts to scenes/ch4.ts) on the topic's herd
 * system (herd/). Every later shot is still the blank skeleton: an empty dark canvas with its
 * captions and voice. The ending card (5.6) is the engine's.
 */
export const topic: Topic = {
  content,
  scenes: { ...blank, ...ch1, ...ch2, ...ch3, ...ch4 },
  voice: clipsOf(manifest, clips),
};
