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
import { ch7 } from './scenes/ch7';

/** The narrator's clips (made by `npm run voice`; see src/voice.ts for which chapters have them). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/** ai-chip: the approved words (content.ts), a scene for every shot, and the narrator's voice. */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7 },
  voice: clipsOf(manifest, clips),
};
