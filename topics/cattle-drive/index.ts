import type { Topic } from '../../src/engine/types';
import { clipsOf } from '../../src/engine/voice-files';
import { content } from './content';
import manifest from './voice/manifest.json';
import { scenes } from './scenes/skeleton';

/** The narrator's clips (Kokoro scratch voice, made by `npm run voice`). */
const clips = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

/**
 * cattle-drive: the blank production skeleton of topics/cattle-drive/03-script.md (flow step 6,
 * before the concept phase). Every shot is an empty dark canvas with its captions and voice; the
 * touch moments (1.4 guess-then-reveal, 2.5 hover-to-inspect) are stubs. The ending card (5.6)
 * is the engine's.
 */
export const topic: Topic = {
  content,
  scenes,
  voice: clipsOf(manifest, clips),
};
