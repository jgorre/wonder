/**
 * The style spike (#/spike): the same shots in each visual direction, to pick the art
 * direction by eye (bible: "chosen by a style spike ... picked by eye").
 *
 * Round one was three directions on three shots from the chip topic. Round two is the range
 * test: Lumen and Diorama on two scenes that flatter neither (a cattle drive, a bank), shown
 * together as "all four", plus one Diorama variant of 4.5 that borrows light.
 *
 * This page is a comparison tool, not part of the product. It has its own tiny player so
 * every picture runs in step: one clock, several pictures.
 *
 *   Keys:  1 2 3  one direction full size      0 / Esc  side by side
 *          ← →    previous / next tab          space    play or pause       r  restart
 */
import '@fontsource-variable/sora';
import '@fontsource-variable/nunito';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/instrument-sans';
import './spike.css';
import { content } from '../../topics/ai-chip/content';
import { prefersReducedMotion } from '../engine/motion';
import { clamp, h, splitSentences } from '../engine/util';
import { H, seg, W } from './canvas';
import { DIRECTIONS } from './directions';
import { HERO, HERO_SECONDS, type HeroVariant } from './hero';
import { buildAuto, RANGE_IDS, RANGE_SECONDS, SHOT_IDS, SHOTS } from './shots';
import type { Direction, DirectionId, ShotId } from './types';
import { V1 } from './v1';
import { MOTION_SHOTS, MOTION_SLUG } from './v1/motion';

/** Widest backing store for one frame, in pixels. Keeps full-screen 4K from costing 4x. */
const MAX_BACKING = 2560;

const FONT_PROBES = [
  '400 20px "Sora Variable"',
  '600 20px "Sora Variable"',
  '500 20px "JetBrains Mono Variable"',
  '600 20px "Nunito Variable"',
  '800 20px "Nunito Variable"',
  '400 20px "Newsreader Variable"',
  'italic 400 20px "Newsreader Variable"',
  '500 20px "Instrument Sans Variable"',
];

/** A tab is one shot, the range test's two scenes together, or the hero frame's variants. */
type Tab = ShotId | 'range' | 'hero' | 'v1' | 'motion';
/** The tabs that are a gallery of whole pictures (with Lumen's 4.5 beside them) and not directions side by side. */
const isGallery = (tab: Tab): tab is 'hero' | 'v1' | 'motion' => tab === 'hero' || tab === 'v1' || tab === 'motion';
const TABS: Tab[] = ['motion', 'v1', 'hero', '1.3', '4.5', '5.3', 'range', 'drive', 'bank'];
const MOTION_SECONDS = Math.max(...MOTION_SHOTS.map((m) => m.seconds));
const tabName = (tab: Tab) => (tab === 'motion' ? 'v1 motion' : tab === 'v1' ? 'v1 stills' : tab === 'hero' ? 'Hero: bank' : tab === 'range' ? 'Range' : tab === 'drive' ? 'Drive' : tab === 'bank' ? 'Bank' : tab);
const tabTests = (tab: Tab) => (tab === 'motion' ? 'First motion test' : tab === 'v1' ? 'Art direction v1' : tab === 'hero' ? 'Art direction v0' : tab === 'range' ? 'All four' : SHOTS[tab].tests);
const tabSeconds = (tab: Tab) => (tab === 'motion' ? MOTION_SECONDS : tab === 'v1' ? 1 : tab === 'hero' ? HERO_SECONDS : tab === 'range' ? RANGE_SECONDS : SHOTS[tab].duration);
const tabShots = (tab: Tab): ShotId[] => (isGallery(tab) ? [] : tab === 'range' ? RANGE_IDS : [tab]);

/** On the hero tab, Lumen's 4.5 plays beside the variants as the benchmark, from just before its plasma. */
const BENCH = 'hero:bench';
const V1_BENCH = 'v1:bench';
const MOTION_BENCH = 'motion:bench';
const motionId = (shot: string) => `motion:${shot}`;
const BENCH_FROM = 7.6;
const heroId = (v: HeroVariant) => `hero:${v.id}`;
/** On the v1 tab nothing moves: the benchmark is frozen at the moment kept as its still. */
const BENCH_STILL = 14;

/** One picture on the page. */
interface Cell {
  el: HTMLElement;
  /** Short name for the performance readout. */
  tag: string;
  id: string;
  cost: number;
  last: number;
  draw(t: number, userP: number | null): void;
}

class Frame implements Cell {
  readonly el: HTMLElement;
  /** Seconds added to the page's clock (the benchmark on the hero tab starts part-way in). */
  offset = 0;
  /** If set, the frame ignores the clock and shows this moment (a still). */
  fixed: number | null = null;
  private canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  private spans: HTMLElement[] = [];
  private sliderEl: HTMLElement | null = null;
  private fill: HTMLElement | null = null;
  private handle: HTMLElement | null = null;
  private hint: HTMLElement | null = null;
  /** Milliseconds the last few frames took to paint (for the performance readout). */
  cost = 0;
  /** How long the most recent frame took to paint, in ms. */
  last = 0;

  constructor(
    parent: HTMLElement,
    readonly dir: Direction,
    readonly shot: ShotId,
    onDrag: (p: number) => void,
    onPick: () => void,
  ) {
    const spec = SHOTS[shot];
    this.el = h('div', `sp-frame sp-${dir.skin}`, parent);
    this.canvas = h('canvas', 'sp-canvas', this.el);
    this.c = this.canvas.getContext('2d')!;
    const hud = h('div', 'sp-hud', this.el);

    const words = h('div', 'sp-words', hud);
    for (const s of splitSentences(spec.words)) {
      this.spans.push(h('span', 'sp-sentence', words, s));
      words.append(' ');
    }

    if (spec.hint) {
      const slider = h('div', 'sp-slider', hud);
      slider.setAttribute('role', 'slider');
      slider.setAttribute('aria-label', 'Build the chip');
      const track = h('div', 'sp-track', slider);
      this.fill = h('div', 'sp-fill', track);
      this.handle = h('div', 'sp-handle', track);
      this.hint = h('div', 'sp-hint', slider, spec.hint);
      this.sliderEl = slider;
      const at = (e: PointerEvent) => {
        const r = track.getBoundingClientRect();
        return clamp((e.clientX - r.left) / r.width);
      };
      let dragging = false;
      slider.addEventListener('pointerdown', (e) => {
        dragging = true;
        slider.setPointerCapture(e.pointerId);
        slider.classList.add('dragging');
        onDrag(at(e));
        e.preventDefault();
        e.stopPropagation();
      });
      slider.addEventListener('pointermove', (e) => dragging && onDrag(at(e)));
      const end = () => {
        dragging = false;
        slider.classList.remove('dragging');
      };
      slider.addEventListener('pointerup', end);
      slider.addEventListener('pointercancel', end);
      slider.addEventListener('click', (e) => e.stopPropagation());
    }

    // The product's chrome, in this direction's clothes: chapter, shot, progress ticks.
    const chrome = h('div', 'sp-chrome', hud);
    const labels = h('div', 'sp-chrome-labels', chrome);
    h('span', 'sp-title', labels, spec.title);
    h('span', 'sp-chapter', labels, spec.chapter);
    h('span', 'sp-shot', labels, spec.index < 0 ? 'test' : shot);
    const bar = h('div', 'sp-progress', chrome);
    // A range test belongs to no topic: it borrows the chip topic's bar, a third of the way in.
    const index = spec.index < 0 ? 15 : spec.index;
    let n = 0;
    for (const ch of content.chapters) {
      const chap = h('span', 'sp-chap', bar);
      chap.style.flexGrow = String(ch.shots.length);
      for (const s of ch.shots) {
        h('span', 'sp-tick' + (n < index ? ' done' : n === index ? ' current' : '') + (s.touch ? ' touch' : ''), chap);
        n++;
      }
    }
    this.el.addEventListener('click', onPick);
  }

  get tag() {
    return this.dir.letter;
  }
  get id() {
    return this.dir.id;
  }
  draw(t: number, userP: number | null) {
    this.render(this.fixed ?? t + this.offset, SHOTS[this.shot].hint ? (userP ?? buildAuto(t)) : 0);
  }

  render(t: number, p: number) {
    const spec = SHOTS[this.shot];
    const width = this.el.clientWidth;
    if (!width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.min(MAX_BACKING, Math.round(width * dpr));
    const bh = Math.round((bw * H) / W);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    this.el.style.setProperty('--u', `${width / W}px`);
    const k = bw / W;
    const c = this.c;
    const before = performance.now();
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this.dir.paint[this.shot]?.(c, { t, p, k });
    this.last = performance.now() - before;
    this.cost = this.cost * 0.9 + this.last * 0.1;

    spec.cues.forEach((cue, i) => {
      const a = seg(t, cue, cue + 0.45);
      this.spans[i].style.opacity = String(a);
    });
    if (this.sliderEl && this.fill && this.handle && this.hint) {
      const appear = seg(t, 0.6, 1.1);
      this.sliderEl.style.opacity = String(appear);
      this.fill.style.width = `${p * 100}%`;
      this.handle.style.left = `${p * 100}%`;
      this.hint.style.opacity = String(appear * (1 - seg(p, 0.005, 0.04)));
      this.sliderEl.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    }
  }
}

/** A hero variant: a canvas and nothing else. Any caption is part of the picture. */
class HeroFrame implements Cell {
  readonly el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  cost = 0;
  last = 0;

  constructor(
    parent: HTMLElement,
    readonly variant: HeroVariant,
    onPick: () => void,
    readonly id: string,
  ) {
    this.el = h('div', 'sp-frame sp-hero', parent);
    this.canvas = h('canvas', 'sp-canvas', this.el);
    this.c = this.canvas.getContext('2d')!;
    this.el.addEventListener('click', onPick);
  }
  get tag() {
    return this.variant.id;
  }
  draw(t: number) {
    const width = this.el.clientWidth;
    if (!width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.min(MAX_BACKING, Math.round(width * dpr));
    const bh = Math.round((bw * H) / W);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    const k = bw / W;
    const c = this.c;
    const before = performance.now();
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this.variant.paint(c, { t, p: 0, k });
    this.last = performance.now() - before;
    this.cost = this.cost * 0.9 + this.last * 0.1;
  }
}

/**
 * A shot of the motion test: the real player, in a frame of its own, so the shot runs through
 * the engine's normal pipeline (its timeline, its words, reduced motion). The page's clock only
 * tells it when to start, stop and seek.
 */
class Embed implements Cell {
  readonly el: HTMLElement;
  private frame: HTMLIFrameElement;
  private running = false;
  private shown = -1;
  private ticks = 0;
  cost = 0;
  last = 0;

  constructor(
    parent: HTMLElement,
    readonly id: string,
    readonly shot: string,
    onPick: () => void,
    private isPlaying: () => boolean,
  ) {
    this.el = h('div', 'sp-frame sp-embed', parent);
    this.frame = h('iframe', 'sp-iframe', this.el);
    this.frame.title = `Shot ${shot}`;
    this.frame.tabIndex = -1;
    this.frame.src = `${location.pathname}${location.search}#/${MOTION_SLUG}/${shot}?t=0`;
    this.el.addEventListener('click', onPick);
  }
  get tag() {
    return this.shot;
  }
  draw(t: number) {
    const api = this.frame.contentWindow?.__explainer;
    if (!api?.state()) return; // still loading
    if (this.isPlaying()) {
      // start (or start again, when the page's clock has jumped), then leave the player to play
      if (!this.running || t < this.shown - 0.2 || t > this.shown + 0.5) {
        if (t < 0.05) api.start(this.shot);
        else {
          api.freeze(this.shot, t);
          api.resume();
        }
        this.running = true;
      }
    } else if (this.running || t !== this.shown) {
      api.freeze(this.shot, t);
      this.running = false;
    }
    this.shown = t;
    if (++this.ticks % 20 === 0) {
      const recent = (api.paint()?.samples ?? []).slice(-30);
      if (recent.length) {
        this.cost = recent.reduce((a, b) => a + b, 0) / recent.length;
        this.last = recent[recent.length - 1];
      }
    }
  }
}

type View = 'side' | DirectionId | `hero:${string}` | `v1:${string}` | `motion:${string}`;

export function renderSpike(host: HTMLElement): () => void {
  const root = h('main', 'spike', host);
  const query = new URLSearchParams(location.hash.split('?')[1] ?? '');

  let tab: Tab = TABS.find((s) => s === query.get('shot')) ?? 'motion';
  let view: View = (DIRECTIONS.find((d) => d.id === query.get('view'))?.id ?? (/^(hero|v1|motion):/.test(query.get('view') ?? '') ? query.get('view') : 'side')) as View;
  let playing = !query.has('t');
  let t = Number(query.get('t') ?? 0);
  /** Set once the viewer has dragged the 5.3 scrubber: from then on it is theirs. */
  let userP: number | null = null;
  let frames: Cell[] = [];
  let last = performance.now();
  let raf = 0;
  let ready = false;

  // ---- page furniture
  const top = h('header', 'spike-top', root);
  const heading = h('div', 'spike-heading', top);
  h('h1', '', heading, 'Style spike');
  h('p', '', heading, 'Art direction v1: the first motion test, then the stills that show the idea, not the world. Then the earlier rounds.');
  const shotTabs = h('div', 'spike-tabs', top);
  const shotButtons = TABS.map((id) => {
    const b = h('button', 'spike-tab', shotTabs);
    h('strong', '', b, tabName(id));
    h('span', '', b, tabTests(id));
    b.addEventListener('click', () => setTab(id));
    return b;
  });
  const viewTabs = h('div', 'spike-tabs', top);
  const viewButtons: [View, HTMLButtonElement][] = [];
  const addView = (v: View, text: string, key: string) => {
    const b = h('button', 'spike-tab', viewTabs);
    h('strong', '', b, key);
    h('span', '', b, text);
    b.addEventListener('click', () => setView(v));
    viewButtons.push([v, b]);
  };
  addView('side', 'Side by side', '0');
  DIRECTIONS.forEach((d, i) => addView(d.id, `${d.letter} · ${d.name}`, String(i + 1)));

  const stageRow = h('section', 'spike-row', root);

  const controls = h('div', 'spike-controls', root);
  const playBtn = h('button', 'spike-btn', controls, 'Pause');
  const restartBtn = h('button', 'spike-btn', controls, 'Restart');
  const scrub = h('input', 'spike-scrub', controls);
  scrub.type = 'range';
  scrub.min = '0';
  scrub.step = '0.01';
  scrub.setAttribute('aria-label', 'Time in the shot');
  const clock = h('span', 'spike-clock', controls);
  const perf = h('span', 'spike-perf', controls);
  playBtn.addEventListener('click', () => setPlaying(!playing));
  restartBtn.addEventListener('click', () => restart());
  scrub.addEventListener('input', () => {
    t = Number(scrub.value);
    userP = null;
    setPlaying(false);
  });

  const notes = h('section', 'spike-notes', root);
  for (const d of DIRECTIONS) {
    const card = h('article', 'spike-note', notes);
    card.dataset.direction = d.id;
    h('h2', '', card, `${d.letter} · ${d.name}`);
    h('p', '', card, d.idea);
    const sw = h('div', 'spike-swatches', card);
    for (const p of d.palette) {
      const chip = h('span', 'spike-swatch', sw);
      chip.style.background = p.hex;
      chip.title = `${p.name} ${p.hex}`;
    }
    h('p', 'spike-type', card, `Words: ${d.type.words}. Labels: ${d.type.labels}.`);
  }
  const heroNotes = h('section', 'spike-hero-notes', root);
  const HERO_NOTES =
    '<p><b>Hero: bank.</b> One frame, built to art direction v0 (since dropped): a key light and a time of day, cast shadows, things that glow, a street that fades into haze, tilt-shift focus, a camera that never rests, grain. ' +
    'The four moods are the same model under four different lights, not four colourings. Lumen&rsquo;s 4.5 plays first, as the benchmark every frame has to stand next to.</p>' +
    '<p>Click a picture, or press <b>1</b> to <b>9</b>, to see it full size; <b>0</b> or <b>Esc</b> to come back. The ranking and what still falls short are in <code>docs/style-spike/hero-bank/README.md</code>.</p>';
  const V1_NOTES =
    '<p><b>v1 stills.</b> Art direction v1: show the idea, not the world. Three still frames, no motion: a plain canvas, a handful of elements, light doing the work, a serif caption on a soft scrim. ' +
    'Lumen&rsquo;s 4.5 sits first, as the benchmark. Each row is one frame: round 1 on the left, round 3 on the right, where the atmosphere is a preset per topic and an intensity per shot ' +
    '(chip: bokeh, flare, faint rings; bank: lamplight, ledger lines, gold motes). Round 2 is in <code>docs/style-spike/v1/round-2/</code>. ' +
    'The bank line is a placeholder: that topic has no approved script yet.</p>' +
    '<p>Click a picture, or press <b>1</b> to <b>7</b>, to see it full size; <b>0</b> or <b>Esc</b> to come back. What works and what doesn&rsquo;t is in <code>docs/style-spike/v1/README.md</code>.</p>';
  const MOTION_NOTES =
    '<p><b>v1 motion.</b> The first motion test: pilot shots 2.4 and 6.3 as real shots, played by the engine&rsquo;s own player with the words from the approved script, ' +
    'the atmosphere drifting at low intensity and a camera that breathes. Lumen&rsquo;s 4.5 plays beside them, from just before its plasma, as the benchmark.</p>' +
    '<p>Click a picture, or press <b>1</b> to <b>3</b>, to see it full size; <b>0</b> or <b>Esc</b> to come back; <b>space</b> to pause, <b>r</b> to restart. ' +
    'Each shot also plays on its own at <code>#/v1-motion/2.4</code> and <code>#/v1-motion/6.3</code>. What works and what doesn&rsquo;t is in <code>docs/style-spike/v1/README.md</code>.</p>';
  const foot = h('p', 'spike-foot', root);
  foot.innerHTML =
    '<b>1 2 3</b> one direction full size · <b>0</b> or <b>Esc</b> side by side · <b>← →</b> change tab · <b>space</b> play or pause · <b>r</b> restart. ' +
    'In 5.3 you can drag the scrubber yourself. <b>Range</b> shows the two range-test scenes in both styles at once; ' +
    '<b>C+</b> is Diorama&rsquo;s 4.5 with borrowed light, not a third style. The write-up and recommendation are in <code>docs/style-spike/README.md</code>.';

  // ---- state changes
  /** The directions that have something to show on this tab. */
  const dirsFor = (which: Tab) => DIRECTIONS.filter((d) => tabShots(which).every((sh) => d.paint[sh]));
  function buildHero() {
    stageRow.replaceChildren();
    const v1 = tab === 'v1';
    const motion = tab === 'motion';
    const bench = motion ? MOTION_BENCH : v1 ? V1_BENCH : BENCH;
    const variants: HeroVariant[] = motion ? [] : v1 ? V1 : HERO;
    const idOf = (v: HeroVariant) => (v1 ? `v1:${v.id}` : heroId(v));
    const ids = [bench, ...variants.map(idOf), ...(motion ? MOTION_SHOTS.map((m) => motionId(m.id)) : [])];
    heroNotes.innerHTML = motion ? MOTION_NOTES : v1 ? V1_NOTES : HERO_NOTES;
    if (view !== 'side' && !ids.includes(view)) view = 'side';
    const solo = view !== 'side';
    stageRow.classList.toggle('solo', solo);
    // on the v1 tab the benchmark sits alone on top, and each row under it is one frame, before and after
    stageRow.classList.toggle('pairs', v1 && !solo);
    stageRow.style.setProperty('--cols', solo ? '1' : v1 ? '2' : '3');
    frames = [];
    const cell = (id: string, title: string, note: string) => {
      const el = h('div', 'spike-cell', stageRow);
      const cap = h('div', 'spike-caption', el);
      h('strong', '', cap, `${ids.indexOf(id) + 1} · ${title}`);
      h('span', '', cap, note);
      return el;
    };
    const pick = (id: string) => () => {
      if (view === 'side') setView(id as View);
    };
    if (!solo || view === bench) {
      const lumen = DIRECTIONS.find((d) => d.id === 'lumen')!;
      const f = new Frame(cell(bench, 'Benchmark · Lumen 4.5', 'The tin plasma from round one: the bar every frame here has to clear.'), lumen, '4.5', () => {}, pick(bench));
      f.offset = BENCH_FROM;
      if (v1) f.fixed = BENCH_STILL;
      Object.defineProperty(f, 'id', { value: bench });
      frames.push(f);
    }
    for (const v of variants) if (!solo || view === idOf(v)) frames.push(new HeroFrame(cell(idOf(v), v.name, v.note), v, pick(idOf(v)), idOf(v)));
    if (motion)
      for (const m of MOTION_SHOTS) {
        const id = motionId(m.id);
        if (!solo || view === id) frames.push(new Embed(cell(id, m.name, m.note), id, m.id, pick(id), () => playing));
      }
    scrub.max = String(tabSeconds(tab));
    shotButtons.forEach((b, i) => b.classList.toggle('on', TABS[i] === tab));
    viewButtons.forEach(([v, b]) => {
      b.classList.toggle('on', v === view);
      b.disabled = v !== 'side';
      // the directions belong to the earlier rounds; here the pictures themselves are the switcher
      b.hidden = v !== 'side';
    });
    root.classList.add('hero');
    paint();
  }
  function build() {
    if (isGallery(tab)) return buildHero();
    root.classList.remove('hero');
    stageRow.replaceChildren();
    const able = dirsFor(tab);
    // A variant only exists on the shot it was made for: anywhere else, fall back to side by side.
    if (view !== 'side' && !able.some((d) => d.id === view)) view = 'side';
    const dirs = view === 'side' ? able : able.filter((d) => d.id === view);
    stageRow.classList.toggle('solo', dirs.length === 1 && tab !== 'range');
    stageRow.classList.remove('pairs');
    stageRow.style.setProperty('--cols', String(tab === 'range' && dirs.length === 1 ? 2 : dirs.length));
    frames = [];
    // One row per shot, one column per direction (the range tab has two rows).
    const order = tab === 'range' && dirs.length === 1 ? tabShots(tab).map((sh) => [sh, dirs[0]] as const) : tabShots(tab).flatMap((sh) => dirs.map((d) => [sh, d] as const));
    for (const [sh, d] of order) {
      const cell = h('div', 'spike-cell', stageRow);
      const cap = h('div', 'spike-caption', cell);
      h('strong', '', cap, `${d.letter} · ${d.name}`);
      h('span', '', cap, tab === 'range' ? SHOTS[sh].chapter : d.idea);
      frames.push(
        new Frame(
          cell,
          d,
          sh,
          (p) => {
            userP = p;
          },
          () => {
            if (view === 'side' && tab !== 'range') setView(d.id);
          },
        ),
      );
    }
    scrub.max = String(tabSeconds(tab));
    shotButtons.forEach((b, i) => b.classList.toggle('on', TABS[i] === tab));
    viewButtons.forEach(([v, b]) => {
      b.classList.toggle('on', v === view);
      b.disabled = v !== 'side' && !able.some((d) => d.id === v);
      b.hidden = false;
    });
    paint();
  }
  function setTab(id: Tab) {
    tab = id;
    restart();
    build();
  }
  function setView(v: View) {
    view = v;
    build();
  }
  function setPlaying(on: boolean) {
    playing = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    last = performance.now();
  }
  function restart() {
    t = 0;
    userP = null;
    setPlaying(true);
  }
  function paint() {
    if (!ready) return;
    for (const f of frames) f.draw(t, userP);
    scrub.value = String(t);
    clock.textContent = `${t.toFixed(1)}s / ${tabSeconds(tab).toFixed(1)}s`;
    perf.textContent = frames.map((f) => `${f.tag} ${f.cost.toFixed(1)} ms`).join(' · ');
  }
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing) {
      t += dt;
      // Hold the last frame for a moment, then loop (unless the viewer took the scrubber).
      if (t > tabSeconds(tab) + 1.2) {
        if (userP === null) t = 0;
        else t = tabSeconds(tab);
      }
    }
    paint();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const i = TABS.indexOf(tab);
    if (e.key === 'ArrowRight') setTab(TABS[(i + 1) % TABS.length]);
    else if (e.key === 'ArrowLeft') setTab(TABS[(i + TABS.length - 1) % TABS.length]);
    else if (e.key === ' ') setPlaying(!playing);
    else if (e.key === 'r') restart();
    else if (e.key === '0') setView('side');
    else if (e.key === 'Escape') {
      if (view !== 'side') setView('side');
      else location.hash = '#/';
    } else if (isGallery(tab) && /^[1-9]$/.test(e.key)) {
      const all =
        tab === 'motion' ? [MOTION_BENCH, ...MOTION_SHOTS.map((m) => motionId(m.id))] : tab === 'v1' ? [V1_BENCH, ...V1.map((v) => `v1:${v.id}`)] : [BENCH, ...HERO.map(heroId)];
      const id = all[Number(e.key) - 1];
      if (id) setView(id as View);
    } else if (['1', '2', '3'].includes(e.key) && DIRECTIONS[Number(e.key) - 1]) setView(DIRECTIONS[Number(e.key) - 1].id);
    else return;
    e.preventDefault();
  };
  window.addEventListener('keydown', onKey);
  const onResize = () => paint();
  window.addEventListener('resize', onResize);

  // Canvas text needs its fonts in memory before the first frame, or it draws a fallback.
  Promise.all(FONT_PROBES.map((f) => document.fonts.load(f)))
    .catch(() => {})
    .then(() => {
      ready = true;
      root.classList.add('ready');
      build();
      last = performance.now();
      raf = requestAnimationFrame(tick);
    });

  // Hooks for the capture and flash-check scripts.
  const freeze = (which: Tab, v: View, bare: boolean) => {
    root.classList.toggle('bare', bare);
    view = v;
    tab = which;
    t = 0;
    userP = null;
    setPlaying(false);
    build();
    return tabSeconds(tab);
  };
  window.__spike = {
    ready: () => ready,
    reducedMotion: prefersReducedMotion,
    /** Every picture there is: each direction's version of each shot it paints. */
    list: () => [
      ...SHOT_IDS.flatMap((s) =>
        DIRECTIONS.filter((d) => d.paint[s]).map((d) => ({ direction: d.id as string, letter: d.letter, name: d.name, shot: s as string, duration: SHOTS[s].duration })),
      ),
      // the hero frame's variants: each is a "direction" of the one shot 'hero'
      ...HERO.map((v) => ({ direction: heroId(v), letter: 'H', name: v.name, shot: 'hero', duration: HERO_SECONDS })),
      // the v1 stills, likewise
      ...V1.map((v) => ({ direction: `v1:${v.id}`, letter: 'V', name: v.name, shot: 'v1', duration: 1 })),
    ],
    /** Show one direction's shot alone, filling the window, frozen at t = 0. Returns its length. */
    solo: (direction, shotId) => freeze(shotId as Tab, direction as View, true),
    /** Every direction side by side, filling the window ('range' for all four range-test pictures). */
    side: (shotId) => freeze(shotId as Tab, 'side', true),
    /** The comparison page as a visitor sees it, on one tab, frozen at a moment. */
    page: (shotId, at) => {
      freeze(shotId as Tab, 'side', false);
      window.__spike.seek(at);
    },
    seek: (at) => {
      t = at;
      setPlaying(false);
      paint();
    },
    cost: () => frames.map((f) => ({ direction: f.id, shot: tab, ms: f.cost, last: f.last })),
  };

  build();
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    root.remove();
  };
}

interface SpikeApi {
  ready(): boolean;
  reducedMotion(): boolean;
  list(): { direction: string; letter: string; name: string; shot: string; duration: number }[];
  solo(direction: string, shot: string): number;
  side(shot: string): number;
  page(shot: string, t: number): void;
  seek(t: number): void;
  cost(): { direction: string; shot: string; ms: number; last: number }[];
}
declare global {
  interface Window {
    __spike: SpikeApi;
  }
}
