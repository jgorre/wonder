import type { Scene } from '../../../src/engine/types';
import { paint71, paint72, paint73, paint74, T71, T72, T73, T74 } from './ch7/s71';
import { shot } from './kit';

/** Chapter 7: The turn. (7.5, the ending card, is the engine's.) */
export const ch7: Record<string, Scene> = {
  // The chain of five stations from 1.7 lights up one by one, each showing its key image.
  '7.1': shot(T71, paint71, { ownLoop: true }),
  // The chain collapses back into the glowing chat bubble.
  '7.2': shot(T72, paint72, { cut: true, ownLoop: true }),
  // The five stations spread across the globe, connected by threads of light.
  '7.3': shot(T73, paint73, { ownLoop: true }),
  // The chain extends into a sixth station that is just an outline, blinking.
  '7.4': shot(T74, paint74, { ownLoop: true }),
};
