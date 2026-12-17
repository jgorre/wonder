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
import { scenes as blank } from './scenes/skeleton';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * cattle-drive, in production (flow step 6) in the "Long shadows" look (look.ts, concepts/).
 * All five chapters are built (scenes/ch1.ts to scenes/ch5.ts) on the topic's herd system
 * (herd/). The blank skeleton stands behind them only as a fallback. The ending card (5.5) is
 * the topic's own (scenes/ch5/deeper.ts).
 */
export const topic: Topic = {
  content,
  scenes: { ...blank, ...ch1, ...ch2, ...ch3, ...ch4, ...ch5 },
  voice: clipsOf(manifest, clips),
  tile,
};
