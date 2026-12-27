/**
 * The contract between a topic and the shared engine.
 *
 * A topic is two things:
 *   1. Content (`TopicContent`): pure data. Chapters, shots, the exact words, touch-moment
 *      settings, sources. No DOM, no imports from scene code, so tools (script check,
 *      timing, capture) can load it in Node.
 *   2. Scenes: one function per shot that draws and animates that shot's visuals.
 *
 * Everything else (navigation, keyboard, progress, chapter markers, words, the
 * touch-moment kit, the screenshot hooks) lives in the engine and is shared by all topics.
 */
import type { Painter } from './canvas';
import type { Tile } from '../home/tile';
import type { Beat, CaptionMode } from './captions';
import type { Clip } from './narrator';

/** Logical stage size. Every scene draws in these coordinates; the engine scales to fit. */
export const STAGE_W = 1600;
export const STAGE_H = 900;
/** Scenes keep meaningful content above this line. Below it the words and chrome sit. */
export const SAFE_H = 640;

// ---------------------------------------------------------------- content

export interface TopicContent {
  slug: string;
  title: string;
  /** One line for the home page: what you will understand at the end. */
  question: string;
  /** Shown on the ending card, e.g. "Last checked: December 2026." */
  lastChecked: string;
  /** Not listed on the home page (the engine's self-test). Still reachable by its address. */
  hidden?: boolean;
  /**
   * What a shot's `label` is. 'caption' (the default, the pilot's): a line set under the words.
   * 'picture': short text that belongs in the picture ("RUBIN · NVIDIA"), drawn by the shot's
   * scene; the player shows nothing for it.
   */
  labels?: 'caption' | 'picture';
  chapters: ChapterContent[];
}

export interface ChapterContent {
  title: string;
  /**
   * An interlude: a short chapter between two others, as the script writes it ("## Interlude:
   * The surface"). It has its own marker in the progress bar but no number, and the chapters
   * after it keep theirs.
   */
  interlude?: boolean;
  shots: ShotContent[];
}

export interface ShotContent {
  /** Script id, e.g. "4.5". Also the deep-link: #/<slug>/4.5 */
  id: string;
  /** The exact on-screen words from the approved script. Never edited here. */
  words: string;
  /**
   * The script's optional "Say:" line: the same sentences as the words, written the way the
   * narrator should say them (a long number, an abbreviation). Never shown; the meaning must
   * not differ. Without it the narrator says the words exactly.
   */
  say?: string;
  /**
   * The script's optional Label line: a company label line under the words ("This is what X
   * does: ..."), or, in a topic whose labels are in the picture, the short on-screen text its
   * scene draws (parts separated by " · ").
   */
  label?: string;
  /** The script's "Screen:" line. Not shown to viewers; shown in the debug overlay (D). */
  screen: string;
  /**
   * Text the script's Screen line puts on screen in quotation marks (e.g. a chat message).
   * The script check verifies each one appears, quoted, in that Screen line.
   */
  quotes?: Record<string, string>;
  /** Present when the shot has an optional touch moment. */
  touch?: TouchContent;
  /**
   * Ending card only: heading plus curated sources. Each is the script's line, character
   * for character: "<emoji> **Title** (https://link). Why it is worth your time."
   * Empty for a topic that draws its own Go deeper page (bank).
   */
  heading?: string;
  sources?: string[];
}

export type TouchContent =
  | {
      kind: 'guess-reveal';
      min: number;
      max: number;
      answer: number;
      /** The reveal, exactly as the script writes it. */
      answerText: string;
    }
  | {
      kind: 'hover-inspect';
      /** Each item: the script's markdown-lite line, and which scene targets show it. */
      items: { md: string; targets: string[] }[];
    }
  | { kind: 'scrubber' }
  | { kind: 'zoom' }
  /** A moment that lives with the topic, not in the kit. The bible says these must earn it. */
  | { kind: 'bespoke'; name: string };

// ---------------------------------------------------------------- scenes

export type Timeline = gsap.core.Timeline;

/**
 * What a touch moment gives back to the engine. The engine routes ArrowUp/ArrowDown and
 * Enter to it (left/right always navigate), and the screenshot loop uses `demo`.
 */
export interface TouchHandle {
  /** ArrowUp (+1) / ArrowDown (-1). */
  nudge?(dir: 1 | -1): void;
  /** Enter. Return true if it did something. */
  commit?(): boolean;
  /**
   * True once the viewer has finished the moment (a guess locked in). Until then a click on
   * the scene does not advance: only the arrow key or the next button skips the moment. A
   * moment with nothing to finish never settles.
   */
  settled?(): boolean;
  /**
   * True once the moment has played out and there is nothing left to watch (the answer has
   * arrived, the build is complete): the player then shows that it is the viewer's turn to
   * move on. Default: as soon as it is settled.
   */
  ready?(): boolean;
  /**
   * Once the viewer has finished the moment and it has played out (settled, then ready), the
   * story carries on by itself: the player moves to the next shot after a short beat, with no
   * press needed (guess-then-reveal: lock in, see the answer, and the film continues). A moment
   * that is skipped never advances on its own.
   */
  advance?: boolean;
  /**
   * For a moment that carries the story on: whether the kit's own answer has landed and had its
   * moment. The film waits for this as well as `ready`, so a scene that sets its own `ready` (for
   * its picture) never cuts the kit's answer short.
   */
  landed?: () => boolean;
  /** What to do, for the hint the player shows ("Drag to guess"). Default: by kind. */
  hint?: string;
  /** Put the moment in a representative state, p in 0..1. Used by the screenshot loop. */
  demo(p: number): void;
  destroy(): void;
}

export interface SceneContext {
  shot: ShotContent;
  /**
   * Paint this shot on a canvas: the surface for real scenes (decision 002). The painter
   * draws one whole frame, in stage coordinates, from the moment it is given; the engine
   * calls it whenever the shot's timeline moves. Call it more than once to stack layers.
   *
   *  - `seconds`: how long the shot lasts, for painters that read the time directly and
   *    add no tweens of their own.
   *  - `ambient`: keep painting after the timeline ends, for motion driven by `frame.life`.
   */
  paint(painter: Painter, opts?: { seconds?: number; ambient?: boolean }): void;
  /** Ask for a fresh frame when something other than time changed (a touch moment moved). */
  repaint(): void;
  /**
   * Fresh 1600x900 SVG for this shot, above the canvas. The animatic draws on it; canvas
   * scenes use it for invisible shapes the viewer can point at (see the hover kit).
   */
  svg: SVGSVGElement;
  /** Fresh HTML layer in the same 1600x900 coordinates, for kit widgets. */
  overlay: HTMLElement;
  /** The shot's timeline. Add tweens; the engine plays, seeks and completes it. */
  tl: Timeline;
  /** Set when sentence `index` of the words appears (seconds). Unset cues follow at reading pace. */
  cue(index: number, time: number): void;
  /**
   * How the words are being shown: 'beats' (one sentence at a time, read then watch) or 'flow'
   * (the earlier mode). A scene timed for both picks its timing by this. See captions.ts.
   */
  captions: CaptionMode;
  /**
   * The shot's sentences as beats: when each arrives and when it leaves. Calling this is what
   * makes a shot play in beats (when the switch is on 'beats'); the scene must keep its own
   * motion out of every beat. Build the list with `beatScript`.
   */
  beats(list: Beat[]): void;
  /** Set when the company label appears. Default: after the last sentence has been read. */
  labelAt(time: number): void;
  /** Enter with a hard cut instead of the default cross-fade (for match cuts from the previous shot). */
  cut(): void;
  /**
   * This shot keeps itself alive while it waits for the viewer (a herd that walks on, a loop of
   * its final state), so the engine should leave it alone. The engine adds no waiting motion of
   * its own today; the mark is kept for when it does.
   */
  ownLoop(): void;
  /**
   * Dress the player for this shot: the words, the chrome and the touch-moment kit take the
   * named look while the shot is on screen (`data-look` on the player, see house.css). Shots
   * that do not ask keep the animatic's plain look.
   */
  look(name: string): void;
  /** Light chapter marker `i` in the progress bar for a moment, at `time` on the shot's timeline. */
  lightChapter(i: number, time: number): void;
  /** An endless ambient timeline (shimmer, blink). Killed with the shot, frozen in captures. */
  loop(vars?: gsap.TimelineVars): Timeline;
  /** Run code that creates tweens after mount (e.g. in an interaction callback). */
  run(fn: () => void): void;
  /** Register this shot's touch moment. */
  touch(handle: TouchHandle): void;
  /** Stage coordinates of chapter marker `i` in the progress bar, for scenes that fly things into it. */
  chapterAnchor(i: number): { x: number; y: number };
  /**
   * True when the viewer's system asks for reduced motion. The engine already calms every
   * shot (see player.ts); scenes read this only for something it cannot know about.
   */
  reducedMotion: boolean;
  /** Seeded random, stable per shot, so every render of a shot is identical. */
  rand: () => number;
  onCleanup(fn: () => void): void;
}

export type Scene = (ctx: SceneContext) => void;

export interface Topic {
  content: TopicContent;
  /** Scene per shot id. A missing scene falls back to a card showing the script's Screen line. */
  scenes: Record<string, Scene>;
  /**
   * The narrator's clips, by shot id: one a sentence, in order (made by `npm run voice`). A
   * shot with none is shown with its captions, as before.
   */
  voice?: Record<string, Clip[]>;
  /** The topic's card on the Question Wall (topics/<slug>/tile.ts). A topic without one is reached by its address alone. */
  tile?: Tile;
}
