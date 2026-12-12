/**
 * The touch-moment kit. Generic, topic-agnostic interactions that every topic shares.
 *
 *   guessReveal   commit to a number on a log scale, then see the real one
 *   hoverInspect  point at parts of a picture to read what they do
 *   scrubber      drag through a process at your own speed
 *   zoom          move through nested levels of scale
 *
 * `createSlider` is the shared drag primitive; bespoke moments that live with a topic
 * build on it so they feel like the rest of the kit.
 *
 * Rules for anything added here:
 *  - Optional by construction: nothing in the kit can block "next".
 *  - No scores, no win or lose states.
 *  - Left/right arrows always navigate. A moment gets up/down and Enter.
 *  - Implement `demo(p)` so the screenshot loop can photograph the moment in use.
 */
export { createSlider, type Slider, type SliderOptions } from './slider';
export { guessReveal, type GuessRevealOptions } from './guess-reveal';
export { hoverInspect, type HoverInspectOptions } from './hover-inspect';
export { scrubber, type ScrubberOptions } from './scrubber';
export { createZoomStack, zoom, type ZoomLevel, type ZoomOptions, type ZoomStack } from './zoom';
