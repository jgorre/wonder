import { gsap } from 'gsap';
import { el } from './svg';
import {
  STAGE_H,
  STAGE_W,
  type Scene,
  type SceneContext,
  type ShotContent,
  type Timeline,
  type Topic,
  type TouchHandle,
} from './types';
import { chapterNames, h, hashString, prng, readTime, splitSentences } from './util';
import { fallbackScene, sourcesScene } from './scenes';
import { prefersReducedMotion } from './motion';
import { CanvasSurface, type PaintStats } from './canvas';
import { BEAT, captionMode, holdTime, setCaptionMode, type Beat, type CaptionMode } from './captions';
import { Narrator, type Clip, type Spoken } from './narrator';

/**
 * The player: one topic, stepped through shot by shot.
 *
 * Rules it guarantees for every topic:
 *  - Right arrow / space always moves forward, and a touch moment never blocks them. While a
 *    shot is still bringing its words, the first press finishes the shot (and stops the
 *    narrator) and the second goes to the next shot. (In beats, captions.ts, a press goes to
 *    the next sentence instead.)
 *  - With the sound on, a narrated shot plays its own timeline and the narrator says each
 *    sentence at the moment its caption would appear. If the narrator is still speaking when
 *    the next sentence is due, the timeline waits for them (the picture keeps breathing): the
 *    narrator is never cut off by the film and never talks over the next sentence. The words
 *    show while they are being said (C hides them); with the sound off (S, or "Read
 *    instead") the shot is exactly the captioned one.
 *  - A large chevron of light (the arrow) at the right-hand side of the screen says whose turn it is: it is
 *    not there while a shot plays, and comes up, calmly, once the shot is waiting for the
 *    viewer. All of that side of the screen then goes on when clicked. A narrated shot is
 *    waiting ARROW_AFTER_WORDS after its last word, whether or not its picture is still
 *    moving: what is still in motion plays on to its natural end under the arrow, and keeps
 *    moving through the dissolve if the viewer goes on first. The reading time a silent viewer
 *    would need after the last sentence is not played out. A touch moment still waits for the
 *    viewer, and a shot with no narration for its own reading time.
 *  - A touch moment that carries the story on (`advance`, e.g. a guess once locked in) plays
 *    its reveal and then moves to the next shot by itself; it never asks for a second press.
 *  - A click on the scene does the same, except during a touch moment: there it does nothing
 *    until the viewer has finished the moment, so a stray click cannot jump ahead.
 *  - The last shot of a topic that hangs on the Question Wall has a way out instead of the arrow:
 *    "More questions", in the same light, once the shot has finished. It, → and space lead back
 *    to the wall; a click on the scene does not (the sources are there to be clicked).
 *  - Left arrow goes back to the previous shot in its finished state.
 *  - Up/down and Enter belong to the current touch moment, if there is one.
 *  - Every shot is rebuilt from scratch and is a pure function of time, so any shot can be
 *    opened, sought and photographed on its own (the screenshot loop depends on this).
 *  - A canvas scene is painted by the engine, not by itself: once when the shot is shown,
 *    then on every frame in which its timeline (or its ambient clock, or its touch moment)
 *    moved, and never otherwise.
 *  - A scene never freezes: once a shot's timeline has ended, its picture breathes (IDLE, below)
 *    until the viewer moves on. A shot with a waiting loop of its own says so (`ctx.ownLoop()`)
 *    and is left alone.
 */

/** What each kind of touch moment asks of the viewer, unless the moment says it better itself. */
const HINTS: Record<NonNullable<ShotContent['touch']>['kind'], string> = {
  'guess-reveal': 'Drag to guess',
  'hover-inspect': 'Point to explore',
  scrubber: 'Drag to play',
  zoom: 'Scroll or drag to zoom',
  bespoke: 'Drag to try',
};
const coarsePointer = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

interface FlatShot {
  shot: ShotContent;
  chapter: number;
}

interface Mounted {
  index: number;
  layer: HTMLElement;
  wordsEl: HTMLElement;
  /** The words, one element a sentence. */
  spans: HTMLElement[];
  /** When each sentence's caption appears on the shot's timeline (the flow captions). */
  ats: number[];
  /** The narrator's clips for this shot, one a sentence, if it has them. */
  clips: Clip[] | null;
  /** True while this shot is being narrated: the player drives its clock, and its words are hidden. */
  voiced: boolean;
  /** Narrated: when each sentence is due on the clock that is running (the timeline, or the stepper). */
  gates: number[];
  /** Narrated: how many sentences have been started. */
  said: number;
  /** Narrated: where the shot's clock has got to (it can run past the end of a stepper that has no more stills to show). */
  at: number;
  /** Narrated: for how long a sentence has been due to sound but the browser has not been playing it. */
  stalled: number;
  /** Narrated: the clock is waiting at a sentence's mark for the narrator to finish the one before. */
  held: boolean;
  /**
   * Narrated: how fast the clock runs (1 is real time). Below 1 when the sentence being said
   * will run past the next one's mark: the shot slows just enough to reach that mark as the
   * narrator finishes, instead of running on and stopping dead there.
   */
  rate: number;
  /** The touch moment's hint ("Drag to guess · or press → to skip"), if the shot has a moment. */
  hintEl: HTMLElement | null;
  /** When the hint arrives on the shot's timeline. */
  hintAt: number;
  /** The label set under the words (a topic whose labels are captions), and when it arrives. */
  labelEl: HTMLElement | null;
  labelAt: number;
  /**
   * When the picture and the words stop changing: the end of the scene's own motion and of the
   * last sentence's fade. Anything on the timeline after this is reading time (and the label
   * and hint arriving), which a narrated shot does not need to sit through.
   */
  settle: number;
  /** A touch moment that carries the story on: seconds left before the film moves on by itself (null: not counting). */
  carryIn: number | null;
  /** Set once the hint has been put away because the moment is finished. */
  hintGone: boolean;
  /** Playing in beats: when each sentence arrives and leaves. Null in the earlier caption mode. */
  beats: Beat[] | null;
  /** Reduced motion in beats: when each sentence's still appears, on the stepper's clock. */
  stepMarks: number[];
  /** Beats: the wait while a chapter's title is read alone, before the shot begins. */
  lead?: gsap.core.Tween;
  tl: Timeline;
  loops: Timeline[];
  gctx: gsap.Context;
  cleanups: (() => void)[];
  touch: TouchHandle | null;
  /** Time by which all words (and the label) are on screen. */
  wordsDone: number;
  cut: boolean;
  /** The shot keeps itself alive while it waits (SceneContext.ownLoop): no idle breath. */
  ownLoop: boolean;
  /**
   * Reduced motion: the shot as a few stills, one per sentence. `at` is when the still appears,
   * `show` is the moment of the shot it shows (the picture as it stands when that sentence ends).
   */
  steps: { at: number; show: number }[];
  stepper: Timeline | null;
  /** The canvas this shot paints on, if its scene asked for one. */
  surface: CanvasSurface | null;
  /** True if the scene has motion that outlives its timeline (driven by `life`). */
  ambient: boolean;
  /** Seconds the shot has been on screen (see Frame.life). */
  life: number;
  /** The film's clock: like `life`, but carried on from the shot before (see Frame.film). */
  film: number;
  /** The picture shows no moment before this one (a film entered from its card: see Player.begin). */
  from: number;
  /** The look this shot asked the player to wear ('' for the animatic's plain one). */
  look: string;
  /** What the last painted frame showed, to skip frames in which nothing moved. */
  painted: { t: number; life: number };
}

export type ShowMode = 'play' | 'end' | number;

/**
 * When the last tween on a timeline ends: where its motion stops. A tween that moves nothing
 * but calls a function (`tl.add(() => {}, 9)`, the way a shot is made to last) is not motion,
 * nor is a timeline that holds only such calls. A `set` is: it changes the picture at its moment.
 */
function motionEnd(tl: gsap.core.Timeline): number {
  let end = 0;
  for (const child of tl.getChildren(false, true, true)) {
    const scale = child.timeScale() || 1;
    if (child instanceof gsap.core.Timeline) {
      const inner = motionEnd(child);
      if (inner > 0) end = Math.max(end, child.startTime() + inner / scale);
      continue;
    }
    if (child.targets().every((t) => typeof t === 'function')) continue;
    end = Math.max(end, child.startTime() + child.totalDuration() / scale);
  }
  return end;
}

/**
 * Whose turn it is (the arrow shows for 'ready' alone). 'playing': the shot is still playing (or the narrator still speaking).
 * 'ready': it has finished and is waiting for the viewer to move on. 'open': a touch moment
 * that is waiting to be used (or skipped). 'over': the film has ended, and the way out is up.
 * '': not saying (a frozen frame; the last shot of a topic with no way out).
 */
export type Turn = '' | 'playing' | 'open' | 'ready' | 'over';

/**
 * The arrow: one shape for every topic, drawn here and nowhere else; a topic only colours it
 * (`--glow` and `--halo` in its look). A plain chevron: two strokes in one even weight with round
 * ends, and nothing more. Drawn twice: a soft light, which is what breathes, and the bright line
 * on it, which holds still.
 */
const ARROW = '<path d="M5 5 L95 95 L5 185"/>';
const ONWARD =
  '<span class="onward-shade"></span><span class="onward-arrow"><span class="onward-glow"></span>' +
  `<svg class="onward-light" viewBox="0 0 100 190" aria-hidden="true">${ARROW}</svg>` +
  `<svg class="onward-line" viewBox="0 0 100 190" aria-hidden="true">${ARROW}</svg></span>`;

/** The way out: the Question Wall, very small, with one card lit, and what is there. */
const WAY_OUT =
  '<span class="way-out-glow"></span><svg viewBox="0 0 64 37" aria-hidden="true"><rect class="lit" x="1" y="1" width="40" height="22.500" rx="2.500"/>' +
  [[44, 1], [44, 13], [1, 26], [22.500, 26], [44, 26]].map(([x, y]) => `<rect x="${x}" y="${y}" width="19" height="10" rx="2"/>`).join('') +
  '</svg><span class="way-out-words">More questions</span>';

/** The breath the narrator leaves between two sentences when one has run into the next one's time. */
const BREATH = 0.28;

/**
 * The "your turn" cue after a narrated shot: seconds from the end of the last narrated word to
 * the arrow starting to come up, whether or not the picture is still moving (it plays on to its
 * end under the arrow). One setting for every topic: tune it here.
 */
export const ARROW_AFTER_WORDS = 0.5;

/** How long the stylesheet lets the arrow wait before it fades in (`--onward-delay`, set from here). Part of ARROW_AFTER_WORDS. */
const ARROW_FADE_DELAY = 0.3;

/**
 * The slowest a narrated shot's clock will run to wait for the narrator. Slower than this
 * reads as stuck rather than calm: the clock runs at this pace and waits the rest at the mark.
 */
const SLOWEST = 0.35;

/**
 * The idle breath: what keeps a finished shot alive while it waits for the viewer. The picture
 * (never the words or the controls) comes a little closer and goes back, wanders a few pixels
 * inside the room that gives it (so its edge never shows), and its light swells and fades.
 * One setting for every topic: tune it here.
 */
const IDLE = {
  /** How much closer the picture comes at the top of a breath, and how long one breath takes (seconds). */
  closer: 0.024,
  breath: 13,
  /** How much of the room at the picture's edges it may wander into, 0..1. */
  wander: 0.5,
  /** How much brighter the light is at the top of its pulse, and how long one pulse takes (seconds). */
  light: 0.08,
  pulse: 7,
  /** Seconds for the breath to come up once a shot has ended, and to settle once the next one plays. */
  rise: 2,
  settle: 2.5,
  /** The still point of the move, in stage units: the middle of the picture, above the words. */
  x: STAGE_W / 2,
  y: 330,
};

/** The beat between a finished moment that carries the story on (an answer revealed) and the next shot. */
const CARRY_BEAT = 0.4;

export interface PlayerState {
  id: string;
  index: number;
  count: number;
  time: number;
  duration: number;
  wordsDone: number;
  ready: boolean;
  /** Beats: the chapter's title is up, alone, and the shot is waiting for it to leave. */
  titled: boolean;
  touch: string | null;
  /** What the shot's picture is drawn on. */
  surface: 'canvas' | 'svg';
  /** How this shot's words are being shown. */
  captions: CaptionMode;
  /** How many sentences its words have, and which are on screen right now (by index). */
  sentences: number;
  showing: number[];
  /** In beats: when each sentence arrives and leaves. */
  beats: Beat[] | null;
  /** True if the shot has a touch moment the viewer has finished (or it has none to finish). */
  settled: boolean;
  /** The viewer's choice: true with the sound on, false off, null while the start screen is up or was never shown. */
  sound: boolean | null;
  /** The start screen ("Start" / "Read instead") is up. */
  gate: boolean;
  /** This shot is being narrated right now (sound on, and it has clips). */
  voiced: boolean;
  /** The narrator is in the middle of a sentence. */
  speaking: boolean;
  /** Narrated: how many of the shot's sentences have been started. */
  said: number;
  /** Narrated: the timeline is waiting for the narrator to finish a sentence. */
  held: boolean;
  /** Narrated: how fast the shot's clock runs (below 1 while it slows for a long sentence). */
  rate: number;
  /** The words show while they are narrated (the default; C turns them off and on). */
  captionsOn: boolean;
  /** Whose turn it is, as the arrow shows it. */
  turn: Turn;
  /** The original pacing: when each sentence's caption appears on the shot's timeline. */
  cues: number[];
  /** When the shot's picture and words stop changing (see Mounted.settle). */
  settle: number;
  /** A touch moment the viewer finished, which carries the story on by itself (no press needed). */
  continuing: boolean;
}

export class Player {
  readonly root: HTMLElement;
  private flat: FlatShot[] = [];
  private current: Mounted | null = null;
  private leaving: Mounted[] = [];
  private stage!: HTMLElement;
  private layers!: HTMLElement;
  private wordsBox!: HTMLElement;
  private chapterLabel!: HTMLElement;
  private shotLabel!: HTMLElement;
  private chapEls: HTMLElement[] = [];
  private tickEls: HTMLElement[] = [];
  private nextBtn!: HTMLButtonElement;
  /** The "your turn" cue: the arrow at the right-hand side of the screen. */
  private onward!: HTMLButtonElement;
  /** The way out at the end of the film, if this topic has a wall to go back to. */
  private wayOut: HTMLButtonElement | null = null;
  private prevBtn!: HTMLButtonElement;
  private debugEl!: HTMLElement;
  private chapterCard!: HTMLElement;
  private toast!: HTMLElement;
  private gateEl!: HTMLElement;
  private soundBtn: HTMLButtonElement | null = null;
  private wordsBtn: HTMLButtonElement | null = null;
  private narrator = new Narrator();
  /** Sound on (true), off (false), or not chosen yet (null: a narrated topic then asks before it plays). */
  private sound: boolean | null;
  /** The start screen is up, and the shot behind it is waiting. */
  private gated = false;
  /** Show the words while they are narrated: on unless the viewer turns them off (C). */
  private captionsOn = true;
  private turn: Turn = '';
  private shownChapter = -1;
  /**
   * The idle breath (IDLE): how far it has come up, 0..1, and its own clock. It belongs to the
   * player, not to a shot, so it carries over a join and settles there instead of jumping.
   */
  private idle = { depth: 0, t: 0 };
  private arriving: { t: number; life: number } | null = null;
  /** "Chapter 3" or "Interlude", by chapter. */
  private chapterNames: string[];
  private debug = false;
  private frozen = false;
  /** CSS pixels per stage unit, as last fitted to the window. */
  private scale = 1;
  private downOnInteractive = false;
  private disposers: (() => void)[] = [];

  constructor(
    host: HTMLElement,
    private topic: Topic,
    private opts: { onExit: () => void; onShot?: (id: string) => void; sound?: boolean | null },
  ) {
    this.sound = opts.sound ?? null;
    topic.content.chapters.forEach((c, chapter) => c.shots.forEach((shot) => this.flat.push({ shot, chapter })));
    this.chapterNames = chapterNames(topic.content.chapters);
    this.root = h('div', 'player', host);
    this.root.style.setProperty('--onward-delay', `${ARROW_FADE_DELAY}s`);
    // so a topic's stylesheet can dress the player (words, colours) for that topic alone
    this.root.dataset.topic = topic.content.slug;
    this.root.dataset.captions = captionMode();
    this.build();
    this.bind();
    this.fit();
  }

  // ------------------------------------------------------------ public

  get count() {
    return this.flat.length;
  }

  indexOf(id: string): number {
    return this.flat.findIndex((f) => f.shot.id === id);
  }

  state(): PlayerState {
    const m = this.current!;
    const { shot } = this.flat[m.index];
    return {
      id: shot.id,
      index: m.index,
      count: this.flat.length,
      time: m.tl.time(),
      duration: m.tl.duration(),
      wordsDone: m.wordsDone,
      ready: m.tl.progress() >= 1,
      titled: !!m.lead,
      touch: shot.touch ? shot.touch.kind : null,
      surface: m.surface ? 'canvas' : 'svg',
      captions: m.beats ? 'beats' : 'flow',
      sentences: m.spans.length,
      // (a sentence is showing only if the words as a whole are: they are held back while a chapter's title is up)
      showing: Number(getComputedStyle(m.wordsEl).opacity) > 0.02 && !this.root.classList.contains('words-hidden') ? m.spans.flatMap((s, i) => (Number(getComputedStyle(s).opacity) > 0.02 && getComputedStyle(s).visibility !== 'hidden' ? [i] : [])) : [],
      beats: m.beats,
      settled: !!m.touch?.settled?.(),
      sound: this.sound,
      gate: this.gated,
      voiced: m.voiced,
      speaking: this.narrator.speaking,
      said: m.said,
      held: m.held,
      rate: m.rate,
      captionsOn: this.captionsOn,
      turn: this.turn,
      cues: m.ats,
      settle: m.settle,
      continuing: this.carries(m),
    };
  }

  /** False until the first shot is up (a film waiting for its card to grow). */
  get begun() {
    return !!this.current;
  }
  /** The viewer's choice of sound so far: null if they have not been asked. */
  get soundOn() {
    return this.sound;
  }

  /**
   * Get ready to begin without the start screen: the click that opened the film is the one that
   * lets a browser play sound. Must be called from that click.
   */
  ready(sound: boolean, index = 0) {
    this.sound = sound && this.narrator.unlock();
    this.syncSound();
    if (this.sound) this.preloadAround(index);
  }

  /**
   * Begin. `from`: the viewer is already looking at this shot's picture (its card, grown to fill
   * the screen), so the picture goes on from what they see: its idle clock at `life`, and no
   * moment before `t` (the fade up from the dark is left out). The words and the narrator start
   * as they always do.
   */
  begin(index: number, from: { t: number; life: number } | null = null) {
    this.arriving = from;
    this.show(index, 'play');
    this.arriving = null;
  }

  /** The viewer is leaving: the narrator stops, the keys are let go, and the picture holds still. */
  rest() {
    for (const d of this.disposers) d();
    this.narrator.stop(0.35);
    for (const m of [...this.leaving, ...(this.current ? [this.current] : [])]) {
      m.lead?.kill();
      m.stepper?.pause();
      m.tl.pause();
      for (const loop of m.loops) loop.pause();
    }
  }

  /** What the narrator has said so far, and when (for the checks). */
  spoken(): Spoken[] {
    return this.narrator.log;
  }

  /** How long each of the current shot's clips really lasts once decoded (the voice check). */
  clipLengths(): (number | null)[] {
    return (this.current?.clips ?? []).map((c) => this.narrator.lengthOf(c));
  }

  /** True if this topic has a narrator and the viewer has not yet said whether they want the sound. */
  private get undecided() {
    return this.sound === null && !!this.topic.voice && captionMode() === 'flow';
  }

  /** Settle the sound question without asking (the screenshot loop, the checks): off, unless it was already chosen. */
  decide(sound = false) {
    if (this.sound === null) this.sound = sound;
    if (this.gated) this.choose(this.sound);
  }

  /** How long the current shot's canvas frames took to paint (the performance check). */
  paintStats(reset = false): PaintStats | null {
    return this.current?.surface?.stats(reset) ?? null;
  }

  /**
   * Fetch (and, once sound is unlocked, decode) every clip of this shot's chapter and of the
   * next chapter, so no sentence ever waits on the network or the decoder.
   * A chapter is a few hundred kilobytes; clips already fetched are not fetched again.
   */
  private preloadAround(index: number) {
    const voice = this.topic.voice;
    if (!voice) return;
    const chapter = this.flat[index].chapter;
    const ids = this.flat.filter((f) => f.chapter === chapter || f.chapter === chapter + 1).map((f) => f.shot.id);
    // this shot first, then the rest in order
    const order = [this.flat[index].shot.id, ...ids.filter((id) => id !== this.flat[index].shot.id)];
    this.narrator.preload(order.flatMap((id) => voice[id] ?? []));
  }

  /** Show a shot. 'play' runs it from the start, 'end' shows its finished state, a number freezes it at that second. */
  show(index: number, mode: ShowMode = 'play') {
    index = Math.max(0, Math.min(this.flat.length - 1, index));
    const old = this.current;
    this.dropLeaving();
    // Whatever was being said belonged to the shot that is leaving.
    this.narrator.stop();
    this.narrator.fresh();
    const m = this.mount(index);
    if (this.arriving) {
      m.life = m.film = this.arriving.life;
      m.from = this.arriving.t;
    }
    this.current = m;
    this.frozen = typeof mode === 'number';
    this.root.classList.toggle('frozen', this.frozen);
    // (the new picture takes up the breath where the old one is; a frozen one has none)
    this.breathe(m, 0);
    // A narrated topic asks first: with sound, or to read. The shot waits behind the question.
    const ask = mode === 'play' && this.undecided;
    this.setGate(ask);
    if (this.sound !== false) this.preloadAround(index);

    old?.lead?.kill();
    if (old) {
      // The film's clock never starts again while the film is running, whichever way the
      // viewer steps: what drifts on it (the air, the camera) must not jump at a join.
      if (!this.frozen) m.film = old.film;
      if (m.cut || this.frozen) {
        this.unmount(old);
      } else {
        // What is still moving in the old picture (motion that ran on under the arrow) keeps
        // moving while it dissolves away: its clock is carried on by onTick, never jumped or stopped.
        this.leaving.push(old);
        old.tl.pause();
        gsap.to([old.wordsEl, old.hintEl].filter((e) => !!e), { autoAlpha: 0, duration: 0.15, overwrite: true });
        if (m.surface) {
          // A painted picture is opaque: it dissolves in over the old one, which stays whole
          // beneath it until it is covered. (Fading both at once dips to the background halfway.)
          gsap.fromTo(m.layer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.inOut', onComplete: () => this.dropLeaving() });
        } else {
          gsap.to(old.layer, { autoAlpha: 0, duration: 0.35, onComplete: () => this.dropLeaving() });
          gsap.fromTo(m.layer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
        }
      }
    }

    const reduced = prefersReducedMotion();
    this.root.classList.toggle('reduced-motion', reduced);
    if (ask) {
      m.tl.pause(0);
    } else if (mode === 'play') {
      // Narrated: the player moves the clock itself (see drive), so it can wait for the narrator.
      m.voiced = this.sound === true && !!m.clips && !m.beats && this.narrator.unlocked;
      // (each sentence is due at its caption's moment, whichever clock is running: under
      // reduced motion the stills change at those same moments)
      m.gates = m.ats;
      if (reduced) {
        this.playStepped(m);
        if (m.voiced) m.stepper!.pause();
      } else if (m.voiced) m.tl.pause(0);
      else m.tl.play(0);
    } else if (mode === 'end') {
      m.tl.progress(1);
      m.life = m.tl.duration();
      if (!old) m.film = m.life;
      // In beats a finished shot has no sentence up. Stepping back to it shows its last one
      // again, so there is something to read.
      // (not on a touch moment: there the hint is the thing to read)
      if (m.beats && m.spans.length && !m.touch) gsap.set(m.spans[m.spans.length - 1], { autoAlpha: 1 });
    } else this.seek(mode);
    const card = this.updateChrome(mode === 'play' && !!m.beats, (mode === 'end' && !!m.beats) || ask);
    // (behind the start screen the chapter has not been announced yet: it will be when the film starts)
    if (ask) this.shownChapter = -1;
    this.syncWords();
    this.updateTurn(m);
    if (card > 0) {
      // In beats a chapter's title is a sentence like any other: it is read alone, and the
      // shot's first sentence waits for it to leave.
      if (m.stepper) {
        m.stepper.pause();
        gsap.killTweensOf(m.wordsEl);
        gsap.set(m.wordsEl, { opacity: 0 });
      } else m.tl.pause(0);
      m.lead = gsap.delayedCall(card, () => this.endLead(m, false));
    }
    this.fitWords(m);
    // Paint now, not on the next tick: a shot must never show an empty canvas.
    this.paintShot(m, true);

    this.opts.onShot?.(this.flat[index].shot.id);
  }

  /**
   * Reduced motion: nothing moves. The shot is shown as stills, one per sentence, each arriving
   * when its sentence would have (so the pace of reading is unchanged), with a soft fade between.
   */
  private playStepped(m: Mounted) {
    const picture = [m.layer.querySelector('svg.scene'), m.surface?.el].filter((e) => !!e);
    const go = (k: number) => {
      m.tl.pause().totalTime(m.steps[k].show, false);
      this.paintShot(m, true);
      // (in beats a still may differ from the one before only by its sentence: then only the words fade)
      const same = k > 0 && m.beats && Math.abs(m.steps[k].show - m.steps[k - 1].show) < 0.6;
      if (k > 0 && !same) gsap.fromTo(picture, { opacity: 0.4 }, { opacity: 1, duration: 0.5, ease: 'power1.out', overwrite: true });
      if (m.beats) gsap.fromTo(m.wordsEl, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out', overwrite: true });
    };
    go(0);
    m.stepper = gsap.timeline();
    m.steps.forEach((step, k) => {
      if (k > 0) m.stepper!.call(() => go(k), [], step.at);
    });
  }

  /**
   * Freeze the current shot at a time. Used by the screenshot loop. `film` holds the film's
   * clock somewhere else than the shot's own time (the beats check: what changes between two
   * frames with the same film clock is the shot's motion, not its idling).
   */
  seek(time: number, film?: number) {
    const m = this.current;
    if (!m) return;
    this.frozen = true;
    this.root.classList.add('frozen');
    this.breathe(m, 0);
    m.lead?.kill();
    m.lead = undefined;
    m.stepper?.kill();
    // suppressEvents=false: scenes draw from onUpdate, so a seek must fire it.
    m.tl.pause().totalTime(Math.min(time, m.tl.duration()), false);
    for (const loop of m.loops) loop.pause().totalTime(time, false);
    // A frozen frame is always the same frame: the ambient clock reads the same as the timeline.
    m.life = m.film = film ?? m.tl.time();
    this.paintShot(m, true);
  }

  /**
   * Paint a shot's canvas if it has one and anything it shows has changed. `force` paints
   * regardless (a seek, a first frame).
   */
  private paintShot(m: Mounted, force = false) {
    const surface = m.surface;
    if (!surface) return;
    const resized = surface.fit(this.scale);
    const t = m.tl.time();
    const moved = t !== m.painted.t || (m.ambient && m.life !== m.painted.life);
    if (!force && !resized && !surface.dirty && !moved) return;
    m.painted = { t, life: m.life };
    // Only a shot that is playing live may trade sharpness for speed: photographs are always full size.
    surface.paint({ t: Math.max(t, m.from), duration: m.tl.duration(), life: m.life, film: m.film, scale: this.scale, reduced: prefersReducedMotion(), live: !this.frozen && !prefersReducedMotion() }, !this.frozen && !force);
  }

  /**
   * The idle breath, `dt` seconds on. It comes up while the shot's timeline is over, settles while
   * one is playing (or the shot keeps itself alive), and moves every picture on screen alike: one
   * camera, also while one shot dissolves into the next.
   */
  private breathe(m: Mounted, dt: number) {
    const idle = this.idle;
    const was = idle.depth;
    if (this.frozen || prefersReducedMotion()) idle.depth = 0;
    else {
      const waiting = !m.ownLoop && !m.lead && !this.gated && m.tl.progress() >= 1;
      idle.depth = Math.max(0, Math.min(1, idle.depth + (waiting ? dt / IDLE.rise : -dt / IDLE.settle)));
    }
    idle.t = idle.depth > 0 ? idle.t + dt : 0;
    if (was === 0 && idle.depth === 0) return;
    const on = idle.depth > 0;
    const depth = idle.depth * idle.depth * (3 - 2 * idle.depth);
    const wave = (period: number) => (2 * Math.PI * idle.t) / period;
    const swell = (period: number) => (1 - Math.cos(wave(period))) / 2;
    const closer = depth * IDLE.closer * swell(IDLE.breath);
    // (unequal periods, so the move never repeats itself exactly)
    const x = IDLE.x * closer * IDLE.wander * Math.sin(wave(IDLE.breath * 1.7));
    const y = IDLE.y * closer * IDLE.wander * Math.sin(wave(IDLE.breath * 2.3));
    const light = 1 + depth * IDLE.light * swell(IDLE.pulse);
    // (a wide window has dark margins beside the picture: it must not grow into them)
    this.layers.style.overflow = on ? 'clip' : '';
    for (const { layer } of [m, ...this.leaving])
      for (const el of layer.querySelectorAll<HTMLElement | SVGSVGElement>(':scope > .scene, :scope > .scene-canvas')) {
        el.style.transformOrigin = on ? `${IDLE.x}px ${IDLE.y}px` : '';
        el.style.transform = on ? `translate(${x.toFixed(3)}px, ${y.toFixed(3)}px) scale(${(1 + closer).toFixed(5)})` : '';
        el.style.filter = on ? `brightness(${light.toFixed(4)})` : '';
        el.style.willChange = on ? 'transform, filter' : '';
      }
  }

  /** Carry on from a frozen moment, in real time. */
  resume() {
    const m = this.current;
    if (!m || !this.frozen) return;
    this.frozen = false;
    this.root.classList.remove('frozen');
    if (prefersReducedMotion()) return;
    m.tl.play();
    for (const loop of m.loops) loop.play();
  }

  /** Put the current touch moment in a representative state (screenshot loop). */
  demo(p: number) {
    this.current?.touch?.demo(p);
  }

  next() {
    const m = this.current;
    if (!m || this.gated) return;
    if (m.beats) {
      // In beats, next is always the next sentence: the next one in this shot if there is
      // one, otherwise the first of the next shot.
      if (!this.frozen) {
        if (m.lead) {
          // the chapter's title is up: next is this shot's first sentence
          this.endLead(m, true);
          return;
        }
        const marks = m.stepper ? m.stepMarks : m.beats.map((b) => b.at);
        const now = m.stepper ? m.stepper.time() : m.tl.time();
        const k = marks.findIndex((at) => at > now + 0.05);
        if (k >= 0) {
          this.skipTo(m, marks[k]);
          return;
        }
      }
    } else if (!this.frozen && this.turn !== 'ready' && m.tl.time() < m.wordsDone - 0.01) {
      // Finish the shot. The narrator stops, and the words they had not reached are shown
      // instead (as the captioned shot shows them), so nothing is lost by skipping.
      m.stepper?.kill();
      this.hush(m);
      m.tl.progress(1);
      return;
    }
    if (m.index < this.flat.length - 1) this.show(m.index + 1, 'play');
    else if (this.turn === 'over') this.opts.onExit();
  }

  /** Stop narrating this shot: the narrator falls silent and the shot is the captioned one from here on. */
  private hush(m: Mounted) {
    this.narrator.stop();
    if (!m.voiced) return;
    m.voiced = false;
    m.held = false;
    this.syncWords();
  }

  /**
   * A narrated shot's clock, moved by hand so that it can wait. It runs at the speed of real
   * time, exactly as the timeline would on its own, except at the mark where a sentence is
   * due: there the sentence is started if the narrator is free (and its clip has arrived),
   * and otherwise the clock stays on the mark until they are. Idle motion is not on this
   * clock, so the picture keeps breathing while it waits.
   */
  private drive(m: Mounted, dt: number) {
    const clock = m.stepper ?? m.tl;
    // If the browser has stopped playing sound (the device went away, the page lost its
    // permission), the narrator would never finish and the shot would wait for ever.
    m.stalled = this.narrator.speaking && !this.narrator.running ? m.stalled + dt : 0;
    if (m.stalled > 2) {
      this.setSound(false, 'The sound stopped: showing the words');
      return;
    }
    let t = m.at + dt * m.rate;
    m.held = false;
    while (m.said < m.gates.length && t >= m.gates[m.said]) {
      const clip = m.clips![m.said];
      const status = this.narrator.status(clip);
      if (status === 'failed') {
        this.setSound(false, 'The voice could not be loaded: showing the words');
        return;
      }
      const free = !this.narrator.speaking && (m.said === 0 || this.narrator.quietFor >= BREATH);
      if (status === 'ready' && free && this.narrator.say(clip)) {
        m.said++;
        // The clip's length is known now: if it (and the breath after it) will outlast the
        // way to the next mark, slow the shot so it arrives there as the narrator is ready.
        const next = m.gates[m.said];
        const room = next === undefined ? Infinity : next - m.gates[m.said - 1];
        const need = (this.narrator.lengthOf(clip) ?? clip.seconds) + BREATH;
        m.rate = need > room ? Math.max(SLOWEST, room / need) : 1;
        continue;
      }
      t = m.gates[m.said];
      m.held = true;
      break;
    }
    // The narrator has said everything and the picture has stopped moving: the shot is done.
    // What is left of its timeline is the reading time a silent viewer would need (and the
    // label and hint arriving at its end); playing that out would leave the narrated viewer
    // looking at a still picture, waiting for a cue that comes for no reason. So the shot
    // goes to its end now, and the label and hint, if they had not arrived, fade in.
    const end = clock.duration();
    if (!m.stepper && m.said >= m.gates.length && !this.narrator.speaking && t >= m.settle && t < end) {
      const late = [
        m.labelEl && t < m.labelAt + 0.5 ? m.labelEl : null,
        m.hintEl && !m.touch?.settled?.() && t < m.hintAt + 0.6 ? m.hintEl : null,
      ].filter((e) => !!e);
      t = end;
      clock.totalTime(end, false);
      if (late.length) gsap.fromTo(late, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' });
    }
    m.at = t;
    const shown = Math.min(t, end);
    if (shown !== clock.time()) clock.totalTime(shown, false);
  }

  // ------------------------------------------------------------ sound and words

  /** The start screen: put it up or take it down. */
  private setGate(on: boolean) {
    if (on === this.gated) return;
    this.gated = on;
    this.root.classList.toggle('gated', on);
    gsap.killTweensOf(this.gateEl);
    if (on) {
      gsap.fromTo(this.gateEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' });
      // (once it can be seen: a hidden button cannot take the focus)
      requestAnimationFrame(() => this.gated && this.gateEl.querySelector<HTMLButtonElement>('.gate-start')?.focus({ preventScroll: true }));
    } else {
      (document.activeElement as HTMLElement | null)?.blur?.();
      gsap.to(this.gateEl, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' });
    }
  }

  /** The viewer's answer on the start screen. Must be called from the click or key press itself: that is what lets a browser play sound. */
  choose(sound: boolean) {
    this.sound = sound && this.narrator.unlock();
    this.setGate(false);
    this.syncSound();
    if (this.current && !this.frozen) this.show(this.current.index, 'play');
  }

  /** Sound on or off (S). Off is exactly the captioned film. */
  setSound(on: boolean, note?: string) {
    if (!this.topic.voice || this.gated) return;
    const m = this.current;
    if (on && !this.narrator.unlock()) {
      this.say('Sound is not available in this browser');
      return;
    }
    this.sound = on;
    this.syncSound();
    if (!on) {
      this.narrator.stop();
      if (m?.voiced) {
        // carry on from this very frame, as the captioned shot: the clock is the timeline's own again
        const clock = m.stepper ?? m.tl;
        this.hush(m);
        if (!this.frozen && clock.progress() < 1) clock.play();
      }
    } else if (m && !this.frozen) {
      this.preloadAround(m.index);
      // part-way through a shot, the narrator cannot join in mid-sentence: the shot starts again
      if (m.clips && !m.beats && m.tl.progress() < 1) this.show(m.index, 'play');
    }
    this.say(note ?? (on ? 'Sound on' : 'Sound off: showing the words'));
  }

  /** Show or hide the words while they are narrated (C). */
  setCaptionsOn(on: boolean) {
    if (!this.topic.voice || this.gated) return;
    this.captionsOn = on;
    this.syncSound();
    this.syncWords();
    this.say(this.sound !== true ? 'The words stay on while the sound is off' : on ? 'Captions on' : 'Captions off');
  }

  /** The words are hidden only while the narrator is saying them, and only if the viewer has turned them off (C). */
  private syncWords() {
    const hidden = !!this.current?.voiced && !this.captionsOn;
    this.root.classList.toggle('words-hidden', hidden);
    // (hidden words are being spoken: a screen reader must not read them out as well)
    if (hidden) this.current?.wordsEl.setAttribute('aria-hidden', 'true');
    else this.current?.wordsEl.removeAttribute('aria-hidden');
  }

  private syncSound() {
    this.root.classList.toggle('sound-on', this.sound === true);
    if (this.soundBtn) {
      this.soundBtn.textContent = this.sound === true ? 'Sound on' : 'Sound off';
      this.soundBtn.setAttribute('aria-pressed', String(this.sound === true));
    }
    if (this.wordsBtn) {
      const shown = this.sound !== true || this.captionsOn;
      this.wordsBtn.textContent = shown ? 'Captions on' : 'Captions off';
      this.wordsBtn.setAttribute('aria-pressed', String(shown));
      this.wordsBtn.disabled = this.sound !== true;
    }
  }

  /** A short notice at the top of the frame. */
  private say(text: string) {
    this.toast.textContent = text;
    gsap.killTweensOf(this.toast);
    gsap.timeline().fromTo(this.toast, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }).to(this.toast, { autoAlpha: 0, duration: 0.6 }, 2.4);
  }

  /** The chapter's title has had its time (or the viewer skipped it): the shot begins. */
  private endLead(m: Mounted, skipped: boolean) {
    m.lead?.kill();
    m.lead = undefined;
    if (skipped) gsap.to(this.chapterCard, { autoAlpha: 0, duration: 0.2, overwrite: true });
    if (m.stepper) {
      gsap.to(m.wordsEl, { opacity: 1, duration: 0.4, ease: 'power1.out', overwrite: true });
      m.stepper.play();
    } else if (skipped && m.beats?.length) this.skipTo(m, m.beats[0].at);
    else m.tl.play();
  }

  /**
   * Skip ahead within a shot, to the moment a sentence arrives. The picture does not jump:
   * the frame that was showing dissolves into the new one.
   */
  private skipTo(m: Mounted, time: number) {
    if (m.stepper) {
      // reduced motion: the stills are on the stepper's clock, and its calls do the rest
      m.stepper.totalTime(time + 0.001, false);
      return;
    }
    const src = m.surface?.el;
    if (src && src.width > 0) {
      const ghost = document.createElement('canvas');
      ghost.className = 'scene-canvas scene-ghost';
      ghost.width = src.width;
      ghost.height = src.height;
      ghost.getContext('2d')!.drawImage(src, 0, 0);
      src.after(ghost);
      const drop = () => {
        gsap.killTweensOf(ghost);
        ghost.width = 0;
        ghost.remove();
      };
      gsap.to(ghost, { opacity: 0, duration: 0.35, ease: 'power1.inOut', onComplete: drop });
      m.cleanups.push(drop);
    }
    m.tl.totalTime(time, false);
    m.tl.play();
    this.paintShot(m, true);
  }

  /** Switch how the words are shown, and play the current shot again in the new mode. */
  setCaptions(mode: CaptionMode) {
    setCaptionMode(mode);
    this.root.dataset.captions = mode;
    if (this.current && !this.frozen) this.show(this.current.index, 'play');
    this.say(mode === 'beats' ? 'Captions: one sentence per beat' : 'Captions: the original pacing');
  }

  prev() {
    const m = this.current;
    if (m && m.index > 0 && !this.gated) this.show(m.index - 1, 'end');
  }

  replay() {
    if (this.current && !this.gated) this.show(this.current.index, 'play');
  }

  setDebug(on: boolean) {
    this.debug = on;
    this.root.classList.toggle('show-debug', on);
  }

  setHud(on: boolean) {
    this.root.classList.toggle('no-hud', !on);
  }

  destroy() {
    this.dropLeaving();
    if (this.current) this.unmount(this.current);
    this.current = null;
    for (const d of this.disposers) d();
    this.narrator.destroy();
    gsap.killTweensOf([this.chapterCard, this.toast, this.gateEl]);
    this.root.remove();
  }

  // ------------------------------------------------------------ building

  private build() {
    const frame = h('div', 'frame', this.root);
    this.stage = h('div', 'stage', frame);
    this.layers = h('div', 'layers', this.stage);

    const hud = h('div', 'hud', frame);
    this.wordsBox = h('div', 'words-box', hud);

    const chrome = h('div', 'chrome', hud);
    this.prevBtn = h('button', 'nav nav-prev', chrome, '‹');
    this.prevBtn.setAttribute('aria-label', 'Back');
    const mid = h('div', 'chrome-mid', chrome);
    const labels = h('div', 'chrome-labels', mid);
    const home = h('button', 'home', labels, this.topic.content.title);
    home.setAttribute('aria-label', 'Back to all topics');
    home.addEventListener('click', () => this.opts.onExit());
    this.chapterLabel = h('span', 'chapter-label', labels);
    if (this.topic.voice) {
      // The same two switches as the S and C keys, for anyone without a keyboard.
      this.soundBtn = h('button', 'opt opt-sound', labels);
      this.soundBtn.addEventListener('click', () => {
        this.soundBtn!.blur();
        this.setSound(this.sound !== true);
      });
      this.wordsBtn = h('button', 'opt opt-words', labels);
      this.wordsBtn.addEventListener('click', () => {
        this.wordsBtn!.blur();
        this.setCaptionsOn(!this.captionsOn);
      });
    }
    this.shotLabel = h('span', 'shot-label', labels);

    const bar = h('div', 'progress', mid);
    let flatIndex = 0;
    this.topic.content.chapters.forEach((c, ci) => {
      const chap = h('button', 'chap', bar);
      chap.style.flexGrow = String(c.shots.length);
      chap.title = `${this.chapterNames[ci]}: ${c.title}`;
      chap.setAttribute('aria-label', chap.title);
      const first = flatIndex;
      chap.addEventListener('click', () => {
        chap.blur();
        this.show(first, 'play');
      });
      for (const shot of c.shots) {
        const tick = h('span', 'tick' + (shot.touch ? ' touch' : ''), chap);
        tick.dataset.id = shot.id;
        this.tickEls.push(tick);
        flatIndex++;
      }
      this.chapEls.push(chap);
    });

    // The forward button in the bar is the plain pair of the back button: it works at any time.
    this.nextBtn = h('button', 'nav nav-next', chrome, '›');
    this.nextBtn.setAttribute('aria-label', 'Next');
    this.prevBtn.addEventListener('click', () => {
      this.prevBtn.blur();
      this.prev();
    });
    this.nextBtn.addEventListener('click', () => {
      this.nextBtn.blur();
      this.next();
    });

    // The cue that it is the viewer's turn. It lies over the whole right-hand side of the screen
    // (not only of the picture: a wide window has dark margins), and is there only while the shot
    // is waiting (see data-turn in the stylesheet).
    this.onward = h('button', 'onward', this.root);
    this.onward.setAttribute('aria-label', 'Continue');
    this.onward.innerHTML = ONWARD;
    this.onward.addEventListener('click', () => {
      this.onward.blur();
      this.next();
    });

    if (this.topic.tile) {
      this.wayOut = h('button', 'way-out', this.root);
      this.wayOut.innerHTML = WAY_OUT;
      this.wayOut.addEventListener('click', () => this.opts.onExit());
    }

    this.debugEl = h('div', 'debug', hud);
    this.chapterCard = h('div', 'chapter-card', hud);
    this.toast = h('div', 'toast', hud);
    this.toast.setAttribute('role', 'status');

    // The start screen of a narrated topic: sound needs a click, so the film asks before it begins.
    this.gateEl = h('div', 'gate', hud);
    this.gateEl.setAttribute('role', 'dialog');
    this.gateEl.setAttribute('aria-label', 'Start');
    h('div', 'gate-title', this.gateEl, this.topic.content.title);
    const choices = h('div', 'gate-choices', this.gateEl);
    const start = h('button', 'gate-btn gate-start', choices);
    h('strong', '', start, 'Start');
    h('span', '', start, 'with sound');
    const read = h('button', 'gate-btn gate-read', choices);
    h('strong', '', read, 'Read instead');
    h('span', '', read, 'no sound');
    start.addEventListener('click', () => this.choose(true));
    read.addEventListener('click', () => this.choose(false));
    const keys = h('div', 'gate-keys', this.gateEl);
    for (const [key, what] of [['→', 'next'], ['←', 'back'], ['S', 'sound'], ['C', 'captions']]) {
      const item = h('span', '', keys);
      h('kbd', '', item, key);
      item.append(` ${what}`);
    }
    this.syncSound();
    // Shown only on a phone held upright (see the stylesheet), between the words and the controls.
    hud.insertBefore(h('div', 'rotate-hint', null, 'Turn your phone sideways for a bigger picture.'), chrome);
  }

  private bind() {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const active = document.activeElement;
      const onControl = active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement;
      if (onControl && (e.key === 'Enter' || e.key === ' ')) return; // let the focused control act
      if (this.gated) {
        // The start screen: → / space / Enter start with sound (a focused button acts for itself, above), R reads.
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') this.choose(true);
        else if (e.key === 'r' || e.key === 'R') this.choose(false);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          const btns = [...this.gateEl.querySelectorAll<HTMLButtonElement>('.gate-btn')];
          btns[(btns.indexOf(active as HTMLButtonElement) + 1) % btns.length]?.focus();
        } else if (e.key === 'Escape') this.opts.onExit();
        else return;
        e.preventDefault();
        return;
      }
      // (a film still waiting for its card to grow: only the way back works)
      if (!this.current && e.key !== 'Escape') return;
      // (a key held down on the way to the end must not run on out of the film)
      if (e.repeat && this.turn === 'over') return;
      const touch = this.current?.touch;
      switch (e.key) {
        case 'ArrowRight':
        case ' ':
        case 'PageDown':
          this.next();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          this.prev();
          break;
        case 'ArrowUp':
          touch?.nudge?.(1);
          break;
        case 'ArrowDown':
          touch?.nudge?.(-1);
          break;
        case 'Enter':
          if (!touch?.commit?.()) this.next();
          break;
        case 'Home':
          this.show(0, 'play');
          break;
        case 'End':
          this.show(this.flat.length - 1, 'play');
          break;
        case 'r':
          this.replay();
          break;
        case 'd':
          this.setDebug(!this.debug);
          break;
        case 's':
        case 'S':
          this.setSound(this.sound !== true);
          break;
        case 'c':
        case 'C':
          this.setCaptionsOn(!this.captionsOn);
          break;
        case 'Escape':
          this.opts.onExit();
          break;
        default:
          return;
      }
      e.preventDefault();
    };

    const interactive = (t: EventTarget | null) =>
      t instanceof Element && !!t.closest('[data-interactive], button, a, input');
    const onDown = (e: PointerEvent) => {
      this.downOnInteractive = interactive(e.target);
    };
    const onClick = (e: MouseEvent) => {
      // A click advances, unless it started or ended on something you can operate.
      if (this.downOnInteractive || interactive(e.target) || this.gated) return;
      // During a touch moment a click on the scene does nothing, so a stray click cannot
      // jump ahead: the arrow key and the next button skip it, and once the viewer has
      // finished the moment a click advances again. The hint stirs, to say where to look.
      const m = this.current;
      if (m && this.flat[m.index].shot.touch && !m.touch?.settled?.()) {
        if (m.hintEl && !this.frozen) gsap.fromTo(m.hintEl, { '--stir': 1 }, { '--stir': 0, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
        return;
      }
      // At the end a click beside a source is only that: the film is left by the way out, or a key.
      if (this.turn === 'over') return;
      this.next();
    };
    const onResize = () => this.fit();
    const tick = (_time: number, deltaMs: number) => this.onTick(deltaMs);
    // Text painted before its font arrived is in the wrong font: paint again when fonts land.
    const onFonts = () => {
      if (this.current?.surface) this.current.surface.dirty = true;
      if (this.current) this.fitWords(this.current);
    };
    document.fonts?.addEventListener?.('loadingdone', onFonts);

    window.addEventListener('keydown', onKey);
    this.root.addEventListener('pointerdown', onDown, true);
    this.root.addEventListener('click', onClick);
    window.addEventListener('resize', onResize);
    gsap.ticker.add(tick);
    this.disposers.push(
      () => window.removeEventListener('keydown', onKey),
      () => window.removeEventListener('resize', onResize),
      () => gsap.ticker.remove(tick),
      () => document.fonts?.removeEventListener?.('loadingdone', onFonts),
    );
  }

  private fit() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const portrait = vw < vh;
    this.root.classList.toggle('portrait', portrait);
    const s = portrait ? vw / STAGE_W : Math.min(vw / STAGE_W, vh / STAGE_H);
    this.scale = s;
    this.root.style.setProperty('--s', String(s));
    // A resized or rotated window needs a canvas of a new size, painted straight away.
    if (this.current) {
      this.fitWords(this.current);
      this.paintShot(this.current);
    }
  }

  /**
   * A caption never runs to more than three lines. A look may set each sentence on its own
   * line; if that would make a fourth, the words are marked `flow` and the look lets them run
   * on as one paragraph instead. A caption longer than the room between the picture and the
   * controls (four lines, or three above a touch moment's hint) is marked `long`, and the plain
   * look sets it a size smaller, so it never runs into the hint or the controls.
   */
  private fitWords(m: Mounted) {
    const el = m.wordsEl;
    if (m.beats) return; // one sentence at a time: there is nothing to run on
    el.classList.remove('flow', 'long');
    const line = parseFloat(getComputedStyle(el).lineHeight);
    if (line > 0 && el.scrollHeight > line * 3.3) el.classList.add('flow');
    if (line > 0 && el.scrollHeight > line * (m.hintEl ? 3.3 : 4.3)) el.classList.add('long');
  }

  private stageScale(): number {
    return this.stage.getBoundingClientRect().width / STAGE_W || 1;
  }

  // ------------------------------------------------------------ shots

  private mount(index: number): Mounted {
    const { shot } = this.flat[index];
    const layer = h('div', 'layer', this.layers);
    layer.dataset.shot = shot.id;
    const svg = el(null, 'svg', { viewBox: `0 0 ${STAGE_W} ${STAGE_H}`, cls: 'scene' });
    layer.appendChild(svg);
    const overlay = h('div', 'overlay', layer);

    const wordsEl = h('div', 'words', this.wordsBox);
    const sentences = splitSentences(shot.words);
    const spans = sentences.map((s) => {
      const span = h('span', 'sentence', wordsEl, s);
      wordsEl.append(' ');
      return span;
    });
    // (a topic whose labels belong in the picture has its scenes draw them)
    const labelEl = shot.label && this.topic.content.labels !== 'picture' ? h('div', 'company-label', wordsEl, shot.label) : null;
    const hintEl = shot.touch ? h('div', 'touch-hint', this.wordsBox) : null;

    const tl = gsap.timeline({ paused: true });
    const cues: (number | undefined)[] = [];
    let labelTime: number | undefined;
    /** The longest a canvas painter said it runs for (it reads the time itself, so its motion is not in any tween). */
    let painted = 0;
    const said: { beats: Beat[] | null } = { beats: null };
    const captions = captionMode();

    const m: Mounted = {
      index,
      layer,
      wordsEl,
      spans,
      ats: [],
      clips: null,
      voiced: false,
      gates: [],
      said: 0,
      at: 0,
      stalled: 0,
      held: false,
      rate: 1,
      hintEl,
      hintAt: 0,
      labelEl: null,
      labelAt: 0,
      settle: 0,
      carryIn: null,
      hintGone: false,
      beats: null,
      stepMarks: [],
      tl,
      loops: [],
      gctx: null as unknown as gsap.Context,
      cleanups: [],
      touch: null,
      wordsDone: 0,
      cut: false,
      ownLoop: false,
      steps: [],
      stepper: null,
      surface: null,
      ambient: false,
      life: 0,
      film: 0,
      from: 0,
      look: '',
      painted: { t: -1, life: -1 },
    };

    const ctx: SceneContext = {
      shot,
      paint: (painter, opts = {}) => {
        m.surface ??= new CanvasSurface(layer, shot.screen);
        m.surface.add(painter);
        if (opts.ambient) m.ambient = true;
        if (opts.seconds) painted = Math.max(painted, opts.seconds);
        if (opts.seconds && tl.duration() < opts.seconds) tl.add(() => {}, opts.seconds);
      },
      repaint: () => {
        if (m.surface) m.surface.dirty = true;
      },
      svg,
      overlay,
      tl,
      cue: (i, time) => {
        cues[i] = time;
      },
      captions,
      beats: (list) => {
        if (captions === 'beats') said.beats = list;
      },
      labelAt: (time) => {
        labelTime = time;
      },
      cut: () => {
        m.cut = true;
      },
      ownLoop: () => {
        m.ownLoop = true;
      },
      look: (name) => {
        m.look = name;
      },
      lightChapter: (i, time) => {
        const chap = this.chapEls[Math.max(0, Math.min(this.chapEls.length - 1, i))];
        tl.fromTo(chap, { '--lit': 0 }, { '--lit': 1, duration: 0.3, ease: 'power2.out' }, time);
        tl.to(chap, { '--lit': 0, duration: 1.6, ease: 'power1.inOut' }, time + 0.3);
        m.cleanups.push(() => chap.style.removeProperty('--lit'));
      },
      loop: (vars = {}) => {
        // Loops are ambient motion (twinkles, drifts): under reduced motion they hold still.
        const loop = gsap.timeline({ repeat: -1, ...vars, ...(prefersReducedMotion() ? { paused: true } : {}) });
        m.loops.push(loop);
        return loop;
      },
      run: (fn) => {
        m.gctx.add(fn);
      },
      touch: (handle) => {
        m.touch = handle;
      },
      chapterAnchor: (i) => this.chapterAnchor(i),
      reducedMotion: prefersReducedMotion(),
      rand: prng(hashString(`${this.topic.content.slug}/${shot.id}`)),
      onCleanup: (fn) => {
        m.cleanups.push(fn);
      },
    };

    // (the ending card is the engine's, unless the topic has drawn its own)
    const scene: Scene = this.topic.scenes[shot.id] ?? (shot.sources ? sourcesScene(this.topic.content) : fallbackScene);

    m.gctx = gsap.context(() => {
      scene(ctx);
      // Where the scene's own motion ends (before any words, label or reading time are added).
      const sceneEnd = Math.max(painted, motionEnd(tl));

      // The touch moment's hint: what to do, and how to skip it.
      const addHint = (after: number) => {
        if (!hintEl || !shot.touch) return;
        h('span', 'touch-hint-do', hintEl, m.touch?.hint ?? HINTS[shot.touch.kind]);
        const skip = h('span', 'touch-hint-skip', hintEl, coarsePointer() ? ' · or tap ' : ' · or press ');
        h('kbd', '', skip, coarsePointer() ? '›' : '→');
        skip.append(' to skip');
        // it arrives with the moment itself: as the shot's own timeline ends
        m.hintAt = Math.max(after, tl.duration() - 0.6);
        tl.fromTo(hintEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power1.out' }, m.hintAt);
      };

      if (said.beats) {
        // Beats: one sentence at a time, in one spot. Each arrives whole, is held for as long
        // as it takes to read, and has left before anything else happens.
        wordsEl.classList.add('beats');
        const beats: Beat[] = [];
        let free = 0;
        sentences.forEach((s, k) => {
          const b = said.beats![k] ?? { at: free, until: free + BEAT.in + holdTime(s) };
          beats.push(b);
          tl.fromTo(spans[k], { autoAlpha: 0 }, { autoAlpha: 1, duration: BEAT.in, ease: 'power1.out' }, b.at);
          tl.to(spans[k], { autoAlpha: 0, duration: BEAT.out, ease: 'power1.in' }, b.until);
          free = b.until + BEAT.out;
        });
        m.beats = beats;
        m.wordsDone = beats.length ? beats[beats.length - 1].at + BEAT.in : 0;
        let end = free;
        if (labelEl && shot.label) {
          const at = labelTime ?? free;
          tl.fromTo(labelEl, { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power2.out' }, at);
          end = Math.max(end, at + readTime(shot.label));
        }
        if (tl.duration() < end) tl.add(() => {}, end);
        addHint(free);
        const total = tl.duration();
        m.settle = total;
        // Reduced motion: a still for each sentence (the calm picture it is read over), and a
        // still of where each motion ends, held for a moment before the next sentence.
        let clock = 0;
        const still = (show: number, dwell: number) => {
          m.steps.push({ at: clock, show });
          clock += dwell;
        };
        if (beats.length && beats[0].at > 0.8) still(beats[0].at - 0.05, 1.2);
        beats.forEach((b, k) => {
          m.stepMarks.push(clock);
          still(b.at + BEAT.in, b.until - b.at + BEAT.out);
          const next = beats[k + 1];
          const after = next ? next.at - 0.05 : total;
          if (after - (b.until + BEAT.out) > 0.5) still(after, next ? 1.4 : 0);
        });
        if (!m.steps.length || m.steps[m.steps.length - 1].show < total) still(total, 0);
      } else {
        // The earlier mode. Words: each sentence appears at its cue, or one reading-length
        // after the previous, and stays.
        let t = 0;
        let lastAt = 0;
        const ats: number[] = [];
        sentences.forEach((s, k) => {
          const at = cues[k] ?? t;
          ats.push(at);
          tl.fromTo(spans[k], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.out' }, at);
          lastAt = at;
          t = at + readTime(s);
        });
        let end = t;
        m.ats = ats;
        // (a voice only if there is a clip for every sentence: a shot is narrated whole or not at all)
        const clips = this.topic.voice?.[shot.id];
        if (clips && clips.length === sentences.length && sentences.length) m.clips = clips;
        m.wordsDone = lastAt + 0.45;
        m.settle = Math.max(sceneEnd, ats.length ? lastAt + 0.45 : 0);
        if (labelEl && shot.label) {
          const at = labelTime ?? t;
          tl.fromTo(labelEl, { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power2.out' }, at);
          m.wordsDone = at + 0.5;
          m.labelEl = labelEl;
          m.labelAt = at;
          // (a label the scene placed is part of its picture; one left to follow the reading is not)
          if (labelTime !== undefined) m.settle = Math.max(m.settle, at + 0.5);
          end = Math.max(end, at + readTime(shot.label));
        }
        // The shot lasts at least as long as it takes to read it.
        if (tl.duration() < end) tl.add(() => {}, end);
        addHint(m.wordsDone);
        // Each still shows the picture as it stands just before the next sentence arrives.
        const total = tl.duration();
        m.steps = ats.length
          ? ats.map((at, k) => ({ at: k === 0 ? 0 : at, show: k < ats.length - 1 ? Math.max(at + 0.5, ats[k + 1] - 0.05) : total }))
          : [{ at: 0, show: total }];
      }
    });

    return m;
  }

  private unmount(m: Mounted) {
    m.lead?.kill();
    gsap.killTweensOf([m.layer, m.wordsEl, m.hintEl].filter((e) => !!e));
    m.stepper?.kill();
    m.tl.kill();
    for (const loop of m.loops) loop.kill();
    m.gctx.kill();
    m.touch?.destroy();
    for (const fn of m.cleanups) fn();
    m.surface?.destroy();
    m.layer.remove();
    m.wordsEl.remove();
    m.hintEl?.remove();
  }

  /**
   * A shot dissolving away keeps moving: its clock runs on in real time to where its motion ends
   * (not into its reading time: no label or hint arrives on a picture that is going), and its
   * ambient clock with it.
   */
  private carryLeaving(m: Mounted, dt: number) {
    if (this.frozen || prefersReducedMotion() || m.stepper) return;
    const until = Math.min(m.settle, m.tl.duration());
    if (m.tl.time() < until) m.tl.totalTime(Math.min(until, m.tl.time() + dt), false);
    if (m.ambient) {
      m.life += dt;
      m.film += dt;
    }
    this.paintShot(m);
  }

  private dropLeaving() {
    for (const m of this.leaving) this.unmount(m);
    this.leaving = [];
  }

  private chapterAnchor(i: number): { x: number; y: number } {
    const chap = this.chapEls[Math.max(0, Math.min(this.chapEls.length - 1, i))];
    const a = chap.getBoundingClientRect();
    const b = this.stage.getBoundingClientRect();
    const s = this.stageScale();
    return { x: (a.left + a.width / 2 - b.left) / s, y: (a.top + a.height / 2 - b.top) / s };
  }

  // ------------------------------------------------------------ chrome

  /** Returns how long the chapter's title holds the shot back (see announceChapter). */
  private updateChrome(alone = false, quiet = false): number {
    const m = this.current!;
    const { shot, chapter } = this.flat[m.index];
    const c = this.topic.content.chapters[chapter];
    this.chapterLabel.textContent = `${this.chapterNames[chapter]} · ${c.title}`;
    const card = this.announceChapter(chapter, alone, quiet);
    this.shotLabel.replaceChildren(shot.id);
    if (shot.touch) h('span', 'shot-label-touch', this.shotLabel, ' · touch moment (optional)');
    this.tickEls.forEach((t, i) => {
      t.classList.toggle('done', i < m.index);
      t.classList.toggle('current', i === m.index);
    });
    this.chapEls.forEach((cEl, i) => cEl.classList.toggle('current', i === chapter));
    this.prevBtn.disabled = m.index === 0;
    this.nextBtn.disabled = m.index === this.flat.length - 1 && !this.wayOut;
    this.root.classList.toggle('has-touch', !!shot.touch);
    this.root.dataset.look = m.look;
    this.debugEl.dataset.screen = shot.screen;
    return card;
  }

  /**
   * Chapter marker: entering a new chapter shows its title for a moment, without stopping
   * anything. In beats that would put two things to read on screen at once, so there the
   * title is `alone`: it is given a sentence's time, and the number of seconds returned is
   * how long the shot must wait for it. `quiet`: no title at all (stepping back into a
   * finished shot in beats, where its last sentence is up).
   */
  private announceChapter(chapter: number, alone = false, quiet = false): number {
    const changed = chapter !== this.shownChapter;
    this.shownChapter = chapter;
    gsap.killTweensOf(this.chapterCard);
    if (!changed || this.frozen || quiet) {
      gsap.set(this.chapterCard, { autoAlpha: 0 });
      return 0;
    }
    const c = this.topic.content.chapters[chapter];
    this.chapterCard.replaceChildren(h('span', 'chapter-card-n', null, this.chapterNames[chapter]), h('strong', '', null, c.title));
    gsap
      .timeline()
      .fromTo(this.chapterCard, { autoAlpha: 0, x: prefersReducedMotion() ? 0 : -16 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out' })
      .to(this.chapterCard, { autoAlpha: 0, duration: alone ? BEAT.out : 0.6 }, alone ? BEAT.in + holdTime(c.title) : 3.2);
    return alone ? BEAT.in + holdTime(c.title) + BEAT.out + BEAT.breath : 0;
  }

  /**
   * Whose turn it is, shown by the arrow (see the stylesheet: `data-turn`). A narrated shot is
   * waiting ARROW_AFTER_WORDS after its last word (its picture may still be moving: it plays on
   * under the arrow). Any other shot, and a touch moment, is still playing while its timeline
   * runs or its narrator speaks; after that it is waiting.
   */
  private updateTurn(m: Mounted) {
    let turn: Turn;
    const { shot } = this.flat[m.index];
    const byWords = m.voiced && !shot.touch;
    if (this.frozen || this.gated) turn = '';
    else if (m.lead) turn = 'playing';
    else if (byWords && (m.said < m.gates.length || this.narrator.sinceWords < Math.max(0, ARROW_AFTER_WORDS - ARROW_FADE_DELAY))) turn = 'playing';
    else if (!byWords && (m.tl.progress() < 1 || (m.voiced && (m.said < m.gates.length || this.narrator.speaking)))) turn = 'playing';
    // (a moment that carries the story on is never waiting for the viewer: the film goes on by itself)
    else if (this.carries(m)) turn = 'playing';
    else if (m.index >= this.flat.length - 1) turn = this.wayOut ? 'over' : '';
    else if (shot.touch) turn = (m.touch?.ready?.() ?? m.touch?.settled?.() ?? false) ? 'ready' : 'open';
    else turn = 'ready';
    if (turn === this.turn) return;
    this.turn = turn;
    this.root.dataset.turn = turn;
  }

  /** The viewer has finished a touch moment that carries the story on (a guess, locked in). */
  private carries(m: Mounted): boolean {
    return !!m.touch?.advance && !!m.touch.settled?.() && m.index < this.flat.length - 1;
  }

  /**
   * A finished moment that carries the story on: once it has played out (and the shot and its
   * narrator are done), the film moves to the next shot after a short beat, by itself.
   */
  private carryOn(m: Mounted, dt: number) {
    if (this.frozen || this.gated || !this.carries(m)) return;
    const done = m.tl.progress() >= 1 && !m.lead && !(m.voiced && (m.said < m.gates.length || this.narrator.speaking));
    if (!done || !(m.touch!.ready?.() ?? true) || !(m.touch!.landed?.() ?? true)) return;
    m.carryIn = (m.carryIn ?? CARRY_BEAT) - dt;
    if (m.carryIn <= 0) this.next();
  }

  private onTick(deltaMs: number) {
    const m = this.current;
    if (!m) return;
    // The ambient clock runs only for a shot that is live: not frozen, not under reduced motion.
    if (m.ambient && !this.frozen && !prefersReducedMotion()) {
      m.life += deltaMs / 1000;
      m.film += deltaMs / 1000;
    }
    if (m.voiced && !this.frozen && !this.gated) this.drive(m, deltaMs / 1000);
    this.paintShot(m);
    for (const old of this.leaving) this.carryLeaving(old, deltaMs / 1000);
    this.breathe(m, deltaMs / 1000);
    // the hint has done its work once the viewer has finished the moment
    if (m.hintEl && !m.hintGone && m.touch?.settled?.()) {
      m.hintGone = true;
      gsap.to(m.hintEl, { autoAlpha: 0, duration: this.frozen ? 0 : 0.4, overwrite: true });
    }
    this.updateTurn(m);
    this.carryOn(m, deltaMs / 1000);
    if (this.debug) {
      const { shot } = this.flat[m.index];
      this.debugEl.textContent = `${shot.id}  ${m.tl.time().toFixed(1)}s / ${m.tl.duration().toFixed(1)}s\nScreen: ${shot.screen}`;
    }
  }
}
