import { houseShot } from '../../../src/engine/house-kit';
import type { Scene } from '../../../src/engine/types';
import { paint11, paint12, paint13, paint14, paint15, T11, T12, T13, T14, T15 } from './ch1/shots';

/** Chapter 1: The mountain that fell */
export const ch1: Record<string, Scene> = {
  // One clean mountain against a night-blue sky, a cap of snow. A slow tremor ring pulses out beneath it.
  '1.1': houseShot(T11, paint11),
  // The north flank bulges outward, slowly. A faint warm glow rises inside the mountain's outline.
  '1.2': houseShot(T12, paint12, { cut: true }),
  // One shudder. The bulging flank breaks free as a single shape and slides away down the slope.
  '1.3': houseShot(T13, paint13, { cut: true }),
  // The glow inside bursts out sideways through the gap: a wide fan of light and dark ash.
  '1.4': houseShot(T14, paint14, { cut: true }),
  // The two moments replay small and side by side, numbered 1 and 2.
  '1.5': houseShot(T15, paint15),
};
