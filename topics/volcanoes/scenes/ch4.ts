import { houseShot } from '../../../src/engine/house-kit';
import type { Scene } from '../../../src/engine/types';
import { paint41, paint42, paint43, paint44, paint45, paint46, paint47, paint48, T41, T42, T43, T44, T45, T46, T47, T48 } from './ch4/shots';

/** Chapter 4: The cap comes off. (4.9, the ending card, is the engine's.) */
export const ch4: Record<string, Scene> = {
  // Two pools side by side. Left: bubbles rise and pop freely. Right: bubbles crowd, swell and can't get out.
  '4.1': houseShot(T41, paint41, { cut: true }),
  // The mountain in cross-section, the glowing magma packed inside its bulge. The flank slides away, as in 1.3, and the magma is suddenly open to the air.
  '4.2': houseShot(T42, paint42, { cut: true }),
  // Close in: one bubble-filled patch of magma bursts into countless fine, sharp fragments.
  '4.3': houseShot(T43, paint43, { cut: true }),
  // Far away now: the broken mountain, a sideways fan, then a tall column climbing far above it into the dark.
  '4.4': houseShot(T44, paint44, { cut: true }),
  // Stillness. The flattened forest as a field of fallen lines, lit faintly. No number on screen.
  '4.5': houseShot(T45, paint45, { cut: true }),
  // The whole journey in one slow line of light: wet rock melting, rising, bubbles forming, the cap coming off.
  '4.6': houseShot(T46, paint46, { cut: true }),
  // The night-side Earth, turning slowly, with about twenty small warm lights on it.
  '4.7': houseShot(T47, paint47, { cut: true }),
  // One of the lights grows into a quiet mountain outline. A single small lit point waits at its foot, watching.
  '4.8': houseShot(T48, paint48, { cut: true }),
};
