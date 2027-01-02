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
import { deeper } from './scenes/deeper';

/** The narrator's clips (Lauren's takes, with Kokoro where the words are newer; made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * bank: six chapters, keeping time with clock.ts. Chapters 1, 2, 3, 5 and 6 are produced (light.ts:
 * solid light and threads of light in a dark green night). Chapter 4 is a storyboard (parts.ts),
 * waiting for production. Its last shot (6.6) is its own Go deeper page (scenes/deeper.ts). It has no card on the
 * Question Wall yet, so it is reached by its address: #/bank/1.1
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, '6.6': deeper },
  voice: clipsOf(manifest, clips),
};
