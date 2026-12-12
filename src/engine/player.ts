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

/**
 * The player: one topic, stepped through shot by shot.
 *
 * Rules it guarantees for every topic:
 *  - Right arrow / space / click always moves forward. If words are still appearing, the
 *    first press shows the rest of the shot; otherwise it goes to the next shot. A touch
 *    moment never blocks.
 *  - Left arrow goes back to the previous shot in its finished state.
 *  - Up/down and Enter belong to the current touch moment, if there is one.
 *  - Every shot is rebuilt from scratch and is a pure function of time, so any shot can be
 *    opened, sought and photographed on its own (the screenshot loop depends on this).
 *  - A canvas scene is painted by the engine, not by itself: once when the shot is shown,
 *    then on every frame in which its timeline (or its ambient clock, or its touch moment)
 *    moved, and never otherwise. A finished shot costs nothing.
 */

interface FlatShot {
  shot: ShotContent;
  chapter: number;
}

interface Mounted {
  index: number;
  layer: HTMLElement;
  wordsEl: HTMLElement;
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
  touch: string | null;
  /** What the shot's picture is drawn on. */
  surface: 'canvas' | 'svg';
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
      touch: shot.touch ? shot.touch.kind : null,
      surface: m.surface ? 'canvas' : 'svg',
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

    if (old) {
      // Playing on from the shot before: the film's clock does not start again.
      if (mode === 'play' && index === old.index + 1) m.film = old.film;
      if (m.cut || this.frozen) {
        this.unmount(old);
      } else {
        this.leaving.push(old);
        old.tl.pause();
        gsap.to(old.wordsEl, { autoAlpha: 0, duration: 0.15, overwrite: true });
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
      m.life = m.film = m.tl.duration();
    } else this.seek(mode);
    this.updateChrome();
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
      if (k > 0) gsap.fromTo(picture, { opacity: 0.4 }, { opacity: 1, duration: 0.5, ease: 'power1.out', overwrite: true });
    };
    go(0);
    m.stepper = gsap.timeline();
    m.steps.forEach((step, k) => {
      if (k > 0) m.stepper!.call(() => go(k), [], step.at);
    });
  }

  /** Freeze the current shot at a time. Used by the screenshot loop. */
  seek(time: number) {
    const m = this.current;
    if (!m) return;
    this.frozen = true;
    this.root.classList.add('frozen');
    m.stepper?.kill();
    // suppressEvents=false: scenes draw from onUpdate, so a seek must fire it.
    m.tl.pause().totalTime(Math.min(time, m.tl.duration()), false);
    for (const loop of m.loops) loop.pause().totalTime(time, false);
    // A frozen frame is always the same frame: the ambient clock reads the same as the timeline.
    m.life = m.film = m.tl.time();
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
    surface.paint({ t, duration: m.tl.duration(), life: m.life, film: m.film, scale: this.scale, reduced: prefersReducedMotion() }, !this.frozen && !force);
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
    if (!this.frozen && m.tl.time() < m.wordsDone - 0.01) {
      m.stepper?.kill();
      m.tl.progress(1);
      return;
    }
    if (m.index < this.flat.length - 1) this.show(m.index + 1, 'play');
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
    gsap.killTweensOf(this.chapterCard);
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

    const tl = gsap.timeline({ paused: true });
    const cues: (number | undefined)[] = [];
    let labelTime: number | undefined;

    const m: Mounted = {
      index,
      layer,
      wordsEl,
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

      // Words: each sentence appears at its cue, or one reading-length after the previous.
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
      // Each still shows the picture as it stands just before the next sentence arrives.
      const total = tl.duration();
      m.steps = ats.length
        ? ats.map((at, k) => ({ at: k === 0 ? 0 : at, show: k < ats.length - 1 ? Math.max(at + 0.5, ats[k + 1] - 0.05) : total }))
        : [{ at: 0, show: total }];
    });

    return m;
  }

  private unmount(m: Mounted) {
    gsap.killTweensOf([m.layer, m.wordsEl]);
    m.stepper?.kill();
    m.tl.kill();
    for (const loop of m.loops) loop.kill();
    m.gctx.kill();
    m.touch?.destroy();
    for (const fn of m.cleanups) fn();
    m.surface?.destroy();
    m.layer.remove();
    m.wordsEl.remove();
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

  private updateChrome() {
    const m = this.current!;
    const { shot, chapter } = this.flat[m.index];
    const c = this.topic.content.chapters[chapter];
    this.chapterLabel.textContent = `Chapter ${chapter + 1} · ${c.title}`;
    this.announceChapter(chapter);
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
  }

  /** Chapter marker: entering a new chapter shows its title for a moment, without stopping anything. */
  private announceChapter(chapter: number) {
    const changed = chapter !== this.shownChapter;
    this.shownChapter = chapter;
    gsap.killTweensOf(this.chapterCard);
    if (!changed || this.frozen) {
      gsap.set(this.chapterCard, { autoAlpha: 0 });
      return;
    }
    const c = this.topic.content.chapters[chapter];
    this.chapterCard.replaceChildren(h('span', 'chapter-card-n', null, `Chapter ${chapter + 1}`), h('strong', '', null, c.title));
    gsap
      .timeline()
      .fromTo(this.chapterCard, { autoAlpha: 0, x: prefersReducedMotion() ? 0 : -16 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: 'power2.out' })
      .to(this.chapterCard, { autoAlpha: 0, duration: 0.6 }, 3.2);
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
    const done = m.tl.progress() >= 1;
    this.nextBtn.classList.toggle('ready', done && m.index < this.flat.length - 1);
    if (this.debug) {
      const { shot } = this.flat[m.index];
      this.debugEl.textContent = `${shot.id}  ${m.tl.time().toFixed(1)}s / ${m.tl.duration().toFixed(1)}s\nScreen: ${shot.screen}`;
    }
  }
}
