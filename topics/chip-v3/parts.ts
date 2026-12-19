/**
 * chip-v3: the few things more than one chapter needs to agree on. (The storyboard's
 * placeholder drawings lived here; every chapter is now painted in scenes/.)
 */
import { content } from './content';

/** The question and the answer in the chat, exactly as the script's 1.1 gives them. */
const QUOTES = content.chapters[0].shots[0].quotes!;
export const CHAT = {
  question: QUOTES.question,
  answer: QUOTES.answer ?? [7, 8, 5, 3, 6, 7, 4, 9, 2, 5, 6, 4, 8, 3, 6, 5, 7, 4, 6, 3, 8, 5].map((n) => '–'.repeat(n)).join(' '),
};

/** The five stations of the journey are chapters 2 to 6; their names are the script's (1.7). */
export const STATION_NAMES = ['design', 'sand', 'light', 'layers', 'memory'];

/** A simple outline of Germany in a 300x400 box (4.9). */
export const GERMANY: [number, number][] = [
  [110, 20], [150, 8], [165, 40], [215, 30], [250, 60], [262, 120], [280, 170], [262, 200], [282, 250],
  [240, 290], [262, 340], [215, 372], [150, 388], [95, 378], [70, 392], [50, 340], [28, 290], [22, 230],
  [10, 180], [32, 120], [42, 70], [80, 60],
];

