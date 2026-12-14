import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { ch5 } from './scenes/ch5';
import { ch6 } from './scenes/ch6';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * cattle-drive: the narrated animatic of topics/cattle-drive/03-script.md (flow step 4).
 * Placeholder shots in the topic's palette and air (dust in low sun). The herd (herd.ts) is
 * the recurring image. Touch moments: 1.4 guess-then-reveal, 2.5 hover-to-inspect, 4.5 turn
 * the stampede (bespoke, moments/turn.ts). The ending card (6.4) is the engine's.
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6 },
  voice: clipsOf(manifest, clips),
};
