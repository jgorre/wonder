import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import { tile } from './tile';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * volcanoes: the film of topics/volcanoes/03-script.md, produced in the house style from the
 * house kit (src/engine/house-kit). The voice is the Kokoro scratch voice. The ending card
 * (4.9) is the engine's. Its card on the Question Wall is its own first shot (tile.ts).
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4 },
  voice: clipsOf(manifest, clips),
  tile,
};
