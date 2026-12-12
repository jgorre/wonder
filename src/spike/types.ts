import type { Ctx } from './canvas';

/** The three shots from the chip topic, and the two range tests (topics that flatter neither style). */
export type ShotId = '1.3' | '4.5' | '5.3' | 'drive' | 'bank';
export type DirectionId = 'lumen' | 'diorama' | 'diorama-light';

/** Everything a painter may depend on. Same `Env` in, same picture out. */
export interface Env {
  /** Seconds since the shot started. */
  t: number;
  /** 5.3 only: how far the chip is built, 0..1 (the scrubber). */
  p: number;
  /** Backing-store pixels per stage unit, for cached sprites and hairlines. */
  k: number;
}

export type Painter = (c: Ctx, env: Env) => void;

export interface Direction {
  id: DirectionId;
  /** Letter used on the comparison page and in file names. */
  letter: string;
  name: string;
  /** Which direction's words, labels and chrome it wears (a variant wears its parent's). */
  skin: 'lumen' | 'diorama';
  /** The idea, in one line, for the comparison page. */
  idea: string;
  palette: { name: string; hex: string }[];
  type: { words: string; labels: string };
  /** A variant paints only the shots it was made for. */
  paint: Partial<Record<ShotId, Painter>>;
}
