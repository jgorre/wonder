import { diorama, dioramaLight } from './diorama';
import { lumen } from './lumen';
import type { Direction } from './types';

/**
 * The directions on the comparison page. Round one also had B · Riso (three spot inks on
 * paper); it was ruled out and its code removed (see docs/style-spike/round-1/README.md).
 * "C+" is not a third style: it is Diorama's 4.5 with borrowed light, to test whether
 * Diorama can do awe.
 */
export const DIRECTIONS: Direction[] = [lumen, diorama, dioramaLight];
