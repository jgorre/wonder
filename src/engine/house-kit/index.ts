/**
 * The house kit: what already works on screen in the pilot's Chapter 1 (topics/ai-chip), the
 * produced chip film (topics/chip-v3) and the homepage wall (src/home), lifted into blocks a
 * new topic can start from. Each takes a palette, so topics vary colour and never style.
 *
 * What each block is, the shot it comes from and when to use it: docs/house-kit.md.
 * Every block in motion: `npm run dev`, then #/kit.
 *
 *   const P = CHIP_PALETTE;            // the topic's palette
 *   const stage = stageFor(P);         // the topic's air and camera
 *   const paint: Painter = (c, f) => stage(c, f, { glow: 0.6 }, () => spark(c, P, CX, CY));
 */
export * from './palette';
export * from './stage';
export * from './light';
export * from './motion';
export * from './camera';
export * from './particles';
export * from './solid';
export * from './number';
export * from './type';
export * from './shot';
