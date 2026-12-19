import type { Scene } from '../../../src/engine/types';
import { paint21, T21 } from './ch2/s21';
import { paint22, T22 } from './ch2/s22';
import { paint23, T23 } from './ch2/s23';
import { paint24, T24 } from './ch2/s24';
import { paint25, T25 } from './ch2/s25';
import { paint26, T26 } from './ch2/s26';
import { LANDS_27, paint27, T27 } from './ch2/s27';
import { shot } from './kit';

/** Chapter 2: The idea */
export const ch2: Record<string, Scene> = {
  // The first station glows. A blank sheet of blueprint paper unrolls.
  '2.1': shot(T21, paint21, { cut: true, ownLoop: true, setup: (ctx) => ctx.lightChapter(1, 0.6) }),
  // The question dissolves into a column of numbers. Pairs multiply and feed a running sum. A word pops out.
  '2.2': shot(T22, paint22, { ownLoop: true }),
  // The calculations, lighting up one by one, suddenly all fire at once.
  '2.3': shot(T23, paint23, { ownLoop: true }),
  // Split screen: a few dozen geniuses, one at a time; an army of thousands, all at once.
  '2.4': shot(T24, paint24, { ownLoop: true }),
  // One clerk is a small cluster of switches that adds. Pull back: the clusters tile into the blueprint.
  '2.5': shot(T25, paint25, { ownLoop: true }),
  // The blueprint at NVIDIA: no factory. It rolls up and is handed across to a distant factory.
  '2.6': shot(T26, paint26, { cut: true, ownLoop: true }),
  // The rolled blueprint flies toward the second station.
  '2.7': shot(T27, paint27, { ownLoop: true, setup: (ctx) => ctx.lightChapter(2, LANDS_27) }),
};
