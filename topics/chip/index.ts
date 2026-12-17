import './look.css';
import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import { tile } from './tile';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2, interlude } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { ch5, ch6 } from './scenes/ch5';

/** The narrator's clips (Kokoro, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * chip: the real first topic, at flow step 4, the narrated animatic. Placeholder scenes for
 * every shot (rough labelled shapes, timed to the narrator), the approved words (content.ts),
 * and Kokoro's voice. The ending card (6.4) is the engine's.
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...interlude, ...ch3, ...ch4, ...ch5, ...ch6 },
  voice: clipsOf(manifest, clips),
  tile,
};
