/**
 * The style spike (#/spike): the same three shots in three visual directions, to pick the
 * art direction by eye (bible: "chosen by a style spike ... picked by eye").
 *
 * This page is a comparison tool, not part of the product. It has its own tiny player so
 * all three directions can run in step: one clock, three pictures.
 *
 *   Keys:  1 2 3  one direction full size      0 / Esc  side by side
 *          ← →    previous / next shot         space    play or pause       r  restart
 */
import '@fontsource-variable/sora';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/nunito';
import '@fontsource-variable/jetbrains-mono';
import './spike.css';
import { content } from '../../topics/ai-chip/content';
import { prefersReducedMotion } from '../engine/motion';
import { clamp, h, splitSentences } from '../engine/util';
import { H, seg, W } from './canvas';
import { DIRECTIONS } from './directions';
import { buildAuto, SHOT_IDS, SHOTS } from './shots';
import type { Direction, DirectionId, ShotId } from './types';

/** Widest backing store for one frame, in pixels. Keeps full-screen 4K from costing 4x. */
const MAX_BACKING = 2560;

const FONT_PROBES = [
  '400 20px "Sora Variable"',
  '600 20px "Sora Variable"',
  '500 20px "JetBrains Mono Variable"',
  '400 20px "Fraunces Variable"',
  'italic 400 20px "Fraunces Variable"',
  '700 20px "Fraunces Variable"',
  '600 20px "Nunito Variable"',
  '800 20px "Nunito Variable"',
];

const allShots = content.chapters.flatMap((c) => c.shots);

class Frame {
  readonly el: HTMLElement;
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
    this.el = h('div', `sp-frame sp-${dir.id}`, parent);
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
    h('span', 'sp-title', labels, content.title);
    h('span', 'sp-chapter', labels, spec.chapter);
    h('span', 'sp-shot', labels, shot);
    const bar = h('div', 'sp-progress', chrome);
    const index = allShots.findIndex((s) => s.id === shot);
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
    this.dir.paint[this.shot](c, { t, p, k });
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

type View = 'side' | DirectionId;

export function renderSpike(host: HTMLElement): () => void {
  const root = h('main', 'spike', host);
  const query = new URLSearchParams(location.hash.split('?')[1] ?? '');

  let shot: ShotId = (SHOT_IDS.find((s) => s === query.get('shot')) ?? '1.3') as ShotId;
  let view: View = (DIRECTIONS.find((d) => d.id === query.get('view'))?.id ?? 'side') as View;
  let playing = !query.has('t');
  let t = Number(query.get('t') ?? 0);
  /** Set once the viewer has dragged the 5.3 scrubber: from then on it is theirs. */
  let userP: number | null = null;
  let frames: Frame[] = [];
  let last = performance.now();
  let raf = 0;
  let ready = false;

  // ---- page furniture
  const top = h('header', 'spike-top', root);
  const heading = h('div', 'spike-heading', top);
  h('h1', '', heading, 'Style spike');
  h('p', '', heading, 'The same three shots in three directions. Pick by eye.');
  const shotTabs = h('div', 'spike-tabs', top);
  const shotButtons = SHOT_IDS.map((id) => {
    const b = h('button', 'spike-tab', shotTabs);
    h('strong', '', b, id);
    h('span', '', b, SHOTS[id].tests);
    b.addEventListener('click', () => setShot(id));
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
  const foot = h('p', 'spike-foot', root);
  foot.innerHTML =
    '<b>1 2 3</b> one direction full size · <b>0</b> or <b>Esc</b> side by side · <b>← →</b> change shot · <b>space</b> play or pause · <b>r</b> restart. ' +
    'In 5.3 you can drag the scrubber yourself. The write-up and recommendation are in <code>docs/style-spike/README.md</code>.';

  // ---- state changes
  function build() {
    stageRow.replaceChildren();
    const dirs = view === 'side' ? DIRECTIONS : DIRECTIONS.filter((d) => d.id === view);
    stageRow.classList.toggle('solo', view !== 'side');
    frames = dirs.map((d) => {
      const cell = h('div', 'spike-cell', stageRow);
      const cap = h('div', 'spike-caption', cell);
      h('strong', '', cap, `${d.letter} · ${d.name}`);
      h('span', '', cap, d.idea);
      return new Frame(
        cell,
        d,
        shot,
        (p) => {
          userP = p;
        },
        () => {
          if (view === 'side') setView(d.id);
        },
      );
    });
    scrub.max = String(SHOTS[shot].duration);
    shotButtons.forEach((b, i) => b.classList.toggle('on', SHOT_IDS[i] === shot));
    viewButtons.forEach(([v, b]) => b.classList.toggle('on', v === view));
    paint();
  }
  function setShot(id: ShotId) {
    shot = id;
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
    const spec = SHOTS[shot];
    const p = spec.hint ? (userP ?? buildAuto(t)) : 0;
    for (const f of frames) f.render(t, p);
    scrub.value = String(t);
    clock.textContent = `${t.toFixed(1)}s / ${spec.duration.toFixed(1)}s`;
    perf.textContent = frames.map((f) => `${f.dir.letter} ${f.cost.toFixed(1)} ms`).join(' · ');
  }
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing) {
      const spec = SHOTS[shot];
      t += dt;
      // Hold the last frame for a moment, then loop (unless the viewer took the scrubber).
      if (t > spec.duration + 1.2) {
        if (userP === null) t = 0;
        else t = spec.duration;
      }
    }
    paint();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const i = SHOT_IDS.indexOf(shot);
    if (e.key === 'ArrowRight') setShot(SHOT_IDS[(i + 1) % SHOT_IDS.length]);
    else if (e.key === 'ArrowLeft') setShot(SHOT_IDS[(i + SHOT_IDS.length - 1) % SHOT_IDS.length]);
    else if (e.key === ' ') setPlaying(!playing);
    else if (e.key === 'r') restart();
    else if (e.key === '0') setView('side');
    else if (e.key === 'Escape') {
      if (view !== 'side') setView('side');
      else location.hash = '#/';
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
  window.__spike = {
    ready: () => ready,
    reducedMotion: prefersReducedMotion,
    list: () => DIRECTIONS.flatMap((d) => SHOT_IDS.map((s) => ({ direction: d.id, letter: d.letter, name: d.name, shot: s, duration: SHOTS[s].duration }))),
    /** Show one direction's shot alone, filling the window, frozen at t = 0. Returns its length. */
    solo: (direction, shotId) => {
      root.classList.add('bare');
      view = direction as DirectionId;
      shot = shotId as ShotId;
      t = 0;
      userP = null;
      setPlaying(false);
      build();
      return SHOTS[shot].duration;
    },
    /** All three side by side, filling the window. */
    side: (shotId) => {
      root.classList.add('bare');
      view = 'side';
      shot = shotId as ShotId;
      t = 0;
      userP = null;
      setPlaying(false);
      build();
      return SHOTS[shot].duration;
    },
    /** The comparison page as a visitor sees it, on one shot, frozen at a moment. */
    page: (shotId, at) => {
      root.classList.remove('bare');
      view = 'side';
      shot = shotId as ShotId;
      userP = null;
      build();
      window.__spike.seek(at);
    },
    seek: (at) => {
      t = at;
      setPlaying(false);
      paint();
    },
    cost: () => frames.map((f) => ({ direction: f.dir.id, ms: f.cost, last: f.last })),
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
  cost(): { direction: string; ms: number; last: number }[];
}
declare global {
  interface Window {
    __spike: SpikeApi;
  }
}
