import { houseShot } from '../../../src/engine/house-kit';
import type { Scene } from '../../../src/engine/types';
import { paint21, paint22, paint23, paint24, paint25, T21, T22, T23, T24, T25 } from './ch2/shots';

/** Chapter 2: Solid rock */
export const ch2: Record<string, Scene> = {
  // The camera sinks below the mountain. For a moment a red liquid layer appears, then cools and hardens into rock.
  '2.1': houseShot(T21, paint21),
  // A tall column of rock, dim and solid. Bands of weight press down from above; the rock glows hot but holds its shape.
  '2.2': houseShot(T22, paint22),
  // One drop of water, lit blue, hangs in the dark.
  '2.3': houseShot(T23, paint23, { cut: true }),
  // A simple cross-section: the sea floor as one dark band sliding down under the land. Blue points travel inside it, then drift up into the rock above, where small warm patches appear.
  '2.4': houseShot(T24, paint24),
  // The warm patches join and rise as glowing blobs, then pool into one chamber of light under the mountain's outline.
  '2.5': houseShot(T25, paint25, { cut: true }),
};
