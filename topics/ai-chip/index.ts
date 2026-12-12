import type { Topic } from '../../src/engine/types';
import { content } from './content';
import { ch1 } from './scenes/ch1';
import { ch2 } from './scenes/ch2';
import { ch3 } from './scenes/ch3';
import { ch4 } from './scenes/ch4';
import { ch5 } from './scenes/ch5';
import { ch6 } from './scenes/ch6';
import { ch7 } from './scenes/ch7';

/** ai-chip: the approved words (content.ts) plus a scene for every shot. */
export const topic: Topic = {
  content,
  scenes: { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7 },
};
