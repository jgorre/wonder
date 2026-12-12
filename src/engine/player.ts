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
import { h, hashString, prng, readTime, splitSentences } from './util';
import { fallbackScene, sourcesScene } from './scenes';
import { prefersReducedMotion } from './motion';
import { CanvasSurface, type PaintStats } from './canvas';
import { BEAT, captionMode, holdTime, setCaptionMode, type Beat, type CaptionMode } from './captions';

/**
 * The player: one topic, stepped through shot by shot.
 *
 * Rules it guarantees for every topic:
 *  - Right arrow / space always moves forward, and a touch moment never blocks them. In
 *    beats (captions.ts) a press goes to the next sentence: the next one in this shot, or the
 *    first of the next shot. In the earlier caption mode, the first press shows the rest of
 *    the shot's words and the second goes to the next shot.
 *  - A click on the scene does the same, except during a touch moment: there it does nothing
 *    until the viewer has finished the moment, so a stray click cannot jump ahead.
 *  - Left arrow goes back to the previous shot in its finished state.
 *  - Up/down and Enter belong to the current touch moment, if there is one.
 *  - Every shot is rebuilt from scratch and is a pure function of time, so any shot can be
 *    opened, sought and photographed on its own (the screenshot loop depends on this).
 *  - A canvas scene is painted by the engine, not by itself: once when the shot is shown,
 *    then on every frame in which its timeline (or its ambient clock, or its touch moment)
 *    moved, and never otherwise. A finished shot costs nothing.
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
  /** The touch moment's hint ("Drag to guess · or press → to skip"), if the shot has a moment. */
  hintEl: HTMLElement | null;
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
  /** The look this shot asked the player to wear ('' for the animatic's plain one). */
  look: string;
  /** What the last painted frame showed, to skip frames in which nothing moved. */
  painted: { t: number; life: number };
}

export type ShowMode = 'play' | 'end' | number;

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
  private prevBtn!: HTMLButtonElement;
  private debugEl!: HTMLElement;
  private chapterCard!: HTMLElement;
  private toast!: HTMLElement;
  private shownChapter = -1;
  private debug = false;
  private frozen = false;
  /** CSS pixels per stage unit, as last fitted to the window. */
  private scale = 1;
  private downOnInteractive = false;
  private disposers: (() => void)[] = [];

  constructor(
    host: HTMLElement,
    private topic: Topic,
    private opts: { onExit: () => void; onShot?: (id: string) => void },
  ) {
    topic.content.chapters.forEach((c, chapter) => c.shots.forEach((shot) => this.flat.push({ shot, chapter })));
    this.root = h('div', 'player', host);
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
      showing: Number(getComputedStyle(m.wordsEl).opacity) > 0.02 ? m.spans.flatMap((s, i) => (Number(getComputedStyle(s).opacity) > 0.02 && getComputedStyle(s).visibility !== 'hidden' ? [i] : [])) : [],
      beats: m.beats,
      settled: !!m.touch?.settled?.(),
    };
  }

  /** How long the current shot's canvas frames took to paint (the performance check). */
  paintStats(reset = false): PaintStats | null {
    return this.current?.surface?.stats(reset) ?? null;
  }

  /** Show a shot. 'play' runs it from the start, 'end' shows its finished state, a number freezes it at that second. */
  show(index: number, mode: ShowMode = 'play') {
    index = Math.max(0, Math.min(this.flat.length - 1, index));
    const old = this.current;
    this.dropLeaving();
    const m = this.mount(index);
    this.current = m;
    this.frozen = typeof mode === 'number';
    this.root.classList.toggle('frozen', this.frozen);

    old?.lead?.kill();
    if (old) {
      // The film's clock never starts again while the film is running, whichever way the
      // viewer steps: what drifts on it (the air, the camera) must not jump at a join.
      if (!this.frozen) m.film = old.film;
      if (m.cut || this.frozen) {
        this.unmount(old);
      } else {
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
    if (mode === 'play') {
      if (reduced) this.playStepped(m);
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
    const card = this.updateChrome(mode === 'play' && !!m.beats, mode === 'end' && !!m.beats);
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
    surface.paint({ t, duration: m.tl.duration(), life: m.life, film: m.film, scale: this.scale, reduced: prefersReducedMotion(), live: !this.frozen && !prefersReducedMotion() }, !this.frozen && !force);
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
    if (!m) return;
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
    } else if (!this.frozen && m.tl.time() < m.wordsDone - 0.01) {
      m.stepper?.kill();
      m.tl.progress(1);
      return;
    }
    if (m.index < this.flat.length - 1) this.show(m.index + 1, 'play');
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
    this.toast.textContent = mode === 'beats' ? 'Captions: one sentence per beat' : 'Captions: earlier mode (the block that grows)';
    gsap.killTweensOf(this.toast);
    gsap.timeline().fromTo(this.toast, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }).to(this.toast, { autoAlpha: 0, duration: 0.6 }, 2.4);
  }

  prev() {
    const m = this.current;
    if (m && m.index > 0) this.show(m.index - 1, 'end');
  }

  replay() {
    if (this.current) this.show(this.current.index, 'play');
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
    gsap.killTweensOf([this.chapterCard, this.toast]);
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
    this.shotLabel = h('span', 'shot-label', labels);

    const bar = h('div', 'progress', mid);
    let flatIndex = 0;
    this.topic.content.chapters.forEach((c, ci) => {
      const chap = h('button', 'chap', bar);
      chap.style.flexGrow = String(c.shots.length);
      chap.title = `Chapter ${ci + 1}: ${c.title}`;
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

    this.debugEl = h('div', 'debug', hud);
    this.chapterCard = h('div', 'chapter-card', hud);
    this.toast = h('div', 'toast', hud);
    this.toast.setAttribute('role', 'status');
    // Shown only on a phone held upright (see the stylesheet), between the words and the controls.
    hud.insertBefore(h('div', 'rotate-hint', null, 'Turn your phone sideways for a bigger picture.'), chrome);
  }

  private bind() {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const active = document.activeElement;
      const onControl = active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement;
      if (onControl && (e.key === 'Enter' || e.key === ' ')) return; // let the focused control act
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
        case 'm':
          this.setCaptions(captionMode() === 'beats' ? 'flow' : 'beats');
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
      if (this.downOnInteractive || interactive(e.target)) return;
      // During a touch moment a click on the scene does nothing, so a stray click cannot
      // jump ahead: the arrow key and the next button skip it, and once the viewer has
      // finished the moment a click advances again. The hint stirs, to say where to look.
      const m = this.current;
      if (m && this.flat[m.index].shot.touch && !m.touch?.settled?.()) {
        if (m.hintEl && !this.frozen) gsap.fromTo(m.hintEl, { '--stir': 1 }, { '--stir': 0, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
        return;
      }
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
   * on as one paragraph instead.
   */
  private fitWords(m: Mounted) {
    const el = m.wordsEl;
    if (m.beats) return; // one sentence at a time: there is nothing to run on
    el.classList.remove('flow');
    const line = parseFloat(getComputedStyle(el).lineHeight);
    if (line > 0 && el.scrollHeight > line * 3.3) el.classList.add('flow');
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
    const labelEl = shot.label ? h('div', 'company-label', wordsEl, shot.label) : null;
    const hintEl = shot.touch ? h('div', 'touch-hint', this.wordsBox) : null;

    const tl = gsap.timeline({ paused: true });
    const cues: (number | undefined)[] = [];
    let labelTime: number | undefined;
    const said: { beats: Beat[] | null } = { beats: null };
    const captions = captionMode();

    const m: Mounted = {
      index,
      layer,
      wordsEl,
      spans,
      hintEl,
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
      steps: [],
      stepper: null,
      surface: null,
      ambient: false,
      life: 0,
      film: 0,
      look: '',
      painted: { t: -1, life: -1 },
    };

    const ctx: SceneContext = {
      shot,
      paint: (painter, opts = {}) => {
        m.surface ??= new CanvasSurface(layer, shot.screen);
        m.surface.add(painter);
        if (opts.ambient) m.ambient = true;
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

    const scene: Scene = shot.sources
      ? sourcesScene(this.topic.content)
      : (this.topic.scenes[shot.id] ?? fallbackScene);

    m.gctx = gsap.context(() => {
      scene(ctx);

      // The touch moment's hint: what to do, and how to skip it.
      const addHint = (after: number) => {
        if (!hintEl || !shot.touch) return;
        h('span', 'touch-hint-do', hintEl, m.touch?.hint ?? HINTS[shot.touch.kind]);
        const skip = h('span', 'touch-hint-skip', hintEl, coarsePointer() ? ' · or tap ' : ' · or press ');
        h('kbd', '', skip, coarsePointer() ? '›' : '→');
        skip.append(' to skip');
        // it arrives with the moment itself: as the shot's own timeline ends
        tl.fromTo(hintEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power1.out' }, Math.max(after, tl.duration() - 0.6));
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
        m.wordsDone = lastAt + 0.45;
        if (labelEl && shot.label) {
          const at = labelTime ?? t;
          tl.fromTo(labelEl, { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power2.out' }, at);
          m.wordsDone = at + 0.5;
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
    this.chapterLabel.textContent = `Chapter ${chapter + 1} · ${c.title}`;
    const card = this.announceChapter(chapter, alone, quiet);
    this.shotLabel.replaceChildren(shot.id);
    if (shot.touch) h('span', 'shot-label-touch', this.shotLabel, ' · touch moment (optional)');
    this.tickEls.forEach((t, i) => {
      t.classList.toggle('done', i < m.index);
      t.classList.toggle('current', i === m.index);
    });
    this.chapEls.forEach((cEl, i) => cEl.classList.toggle('current', i === chapter));
    this.prevBtn.disabled = m.index === 0;
    this.nextBtn.disabled = m.index === this.flat.length - 1;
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
    this.chapterCard.replaceChildren(h('span', 'chapter-card-n', null, `Chapter ${chapter + 1}`), h('strong', '', null, c.title));
    gsap
      .timeline()
      .fromTo(this.chapterCard, { autoAlpha: 0, x: prefersReducedMotion() ? 0 : -16 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out' })
      .to(this.chapterCard, { autoAlpha: 0, duration: alone ? BEAT.out : 0.6 }, alone ? BEAT.in + holdTime(c.title) : 3.2);
    return alone ? BEAT.in + holdTime(c.title) + BEAT.out + BEAT.breath : 0;
  }

  private onTick(deltaMs: number) {
    const m = this.current;
    if (!m) return;
    // The ambient clock runs only for a shot that is live: not frozen, not under reduced motion.
    if (m.ambient && !this.frozen && !prefersReducedMotion()) {
      m.life += deltaMs / 1000;
      m.film += deltaMs / 1000;
    }
    this.paintShot(m);
    // the hint has done its work once the viewer has finished the moment
    if (m.hintEl && !m.hintGone && m.touch?.settled?.()) {
      m.hintGone = true;
      gsap.to(m.hintEl, { autoAlpha: 0, duration: this.frozen ? 0 : 0.4, overwrite: true });
    }
    const done = m.tl.progress() >= 1;
    this.nextBtn.classList.toggle('ready', done && m.index < this.flat.length - 1);
    if (this.debug) {
      const { shot } = this.flat[m.index];
      this.debugEl.textContent = `${shot.id}  ${m.tl.time().toFixed(1)}s / ${m.tl.duration().toFixed(1)}s\nScreen: ${shot.screen}`;
    }
  }
}
