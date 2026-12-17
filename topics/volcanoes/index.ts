import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import manifest from './voice/manifest.json';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { scenes as blank } from './scenes/skeleton';

/** The narrator's clips (Kokoro, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/** volcanoes, in the look "Cold mountain, hot rock" (concepts/). The blank skeleton stands behind the built chapters as a fallback. */
export const topic: Topic = {
  content,
  scenes: { ...blank, ...ch1, ...ch2, ...ch3, ...ch4 },
  voice: clipsOf(manifest, clips),
};
