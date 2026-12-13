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

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * chip-v3: the narrated animatic of topics/chip/03-script-v3.md (flow step 4). Chapter 1 is the
 * pilot's gold-standard art; Chapters 2–7 are the pilot's placeholders, copied from topics/ai-chip
 * and renumbered to v3, with simple new shots where v3 has something new (2.1, 3.5, 4.1, 4.3,
 * 5.1, 5.2, 5.10). The ending card (7.5) is the engine's.
 */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7 },
  voice: clipsOf(manifest, clips),
};
