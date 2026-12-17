/**
 * The Question Wall: cards hanging on a dark wall that nothing lights but the cards. Every card is a small living
 * scene on its own clock. Under the pointer (or the keyboard's focus) a card lifts, its clock runs faster, the rest
 * of its scene comes in and its light brightens a little.
 */
import { clamp, ease, lerp, seg } from '../engine/draw';
import { prefersReducedMotion } from '../engine/motion';
import { h } from '../engine/util';
import { layout, type Card, type Layout } from './cards';
import { WallLight, type Lamp } from './light';
import { HZ } from './paint';
import { living, type Living } from './tile';
import { ask, fonts } from './type';

export interface Hung {
  i: number;
  a: Card;
  place: HTMLElement;
  card: HTMLElement;
  c: CanvasRenderingContext2D;
  scene: Living;
  /** Its own clock, and how awake it is (0..1), eased by a spring that starts and stops gently. */
  t: number;
  v: number;
  speed: number;
  over: boolean;
  /** A placeholder that has been asked: seconds it goes on saying "Coming soon", and how far its light has drawn back. */
  saying: number;
  back: number;
  /** How much light it gives asleep and awake. */
  gain: [number, number];
  /** Its scene's light at its last painting, against its usual (see Paint). */
  swell: number;
}
/** Where a card stands, lifted or not, in stage units. */
export interface Stand { x: number; y: number; w: number; h: number; r: number; g: number }
/** A card that is off the wall, on its way into its film or back: where its light comes from meanwhile, and how much of the wall it has left behind. */
export interface Away { q: Hung; lamp: Omit<Lamp, 'gain'>; swell: number; rest: number; dark: number }

/** How long a placeholder says "Coming soon", in seconds. */
const SAY = 2.4;
/** How far the light stands out behind a card. */
export const ledge = (v: number) => lerp(7, 13, v);
/** Where the dark face under the words ends, and over how much of the card the scene comes up out of it. */
export const edge = ({ a, v, back }: Hung): [number, number] => [lerp(0.36, 0.3, v) + a.dark + 0.16 * back, 0.3 + a.dark / 2];
/** The dark face: `x0` to `x1` is where the scene comes up out of it. */
export function shade(c: CanvasRenderingContext2D, face: string, x0: number, x1: number) {
  const m = c.createLinearGradient(x0, 0, x1, 0);
  for (let i = 0; i <= 8; i++) m.addColorStop(i / 8, face + Math.round(255 * (1 - (i / 8) ** 2 * (3 - (2 * i) / 8))).toString(16).padStart(2, '0'));
  return m;
}

export class Wall {
  readonly root: HTMLElement;
  readonly hung: Hung[];
  /** CSS pixels per stage unit, and where the stage's corner is in the window. */
  s = 1;
  ox = 0;
  oy = 0;
  private plan: Layout;
  private tall: boolean;
  private room: HTMLElement;
  private stage: HTMLElement;
  private cv: HTMLCanvasElement;
  private light: WallLight | null = null;
  private status: HTMLElement;
  private age = 0;
  private frames = 0;
  private window = { w: 0, h: 0 };

  static async build(host: HTMLElement, pick: (slug: string) => void) {
    await fonts();
    return new Wall(host, pick);
  }

  private constructor(host: HTMLElement, pick: (slug: string) => void) {
    this.tall = innerWidth < innerHeight;
    this.plan = layout(this.tall);
    this.root = h('main', 'wall', host);
    this.cv = h('canvas', 'wall-light', this.root);
    this.room = h('div', 'wall-room', this.root);
    this.stage = h('div', 'wall-stage', this.room);
    h('h1', 'wall-head', this.stage, 'iWonder');
    this.hung = this.plan.cards.map((a, i) => this.hang(a, i, pick));
    h('p', 'wall-note', this.stage, 'Free. No ads. No accounts. Made to make you curious.');
    this.status = h('div', 'wall-status', this.root);
    this.status.setAttribute('role', 'status');
    try {
      this.light = new WallLight(this.cv, this.hung.map((q) => q.a.tile.ring));
    } catch (e) {
      // (no WebGL 2 here: the cards hang on a plain dark wall)
      console.warn(e);
    }
    this.fit();
  }

  private hang(a: Card, i: number, pick: (slug: string) => void): Hung {
    const name = a.lines.replace(/\n/g, ' ');
    const place = a.soon ? h('button', 'place', this.stage) : h('a', 'place', this.stage);
    place.setAttribute('aria-label', name);
    place.style.setProperty('--lit', a.tile.lit);
    const card = h('span', 'card', place);
    card.style.background = a.tile.face;
    const cv = h('canvas', '', card);
    const q: Hung = { i, a, place, card, c: cv.getContext('2d', { alpha: false })!, scene: null!, t: 0, v: 0, speed: 0, over: false, saying: 0, back: 0, gain: [0, 0], swell: 0 };
    place.addEventListener('pointerenter', () => (q.over = true));
    place.addEventListener('pointerleave', () => (q.over = place.matches(':focus-visible')));
    place.addEventListener('focus', () => place.matches(':focus-visible') && (q.over = true));
    place.addEventListener('blur', () => (q.over = place.matches(':hover')));
    if (place instanceof HTMLAnchorElement) {
      place.href = `#/${a.name}`;
      place.addEventListener('click', (e) => {
        // (a new tab, a new window: the browser's own business)
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        pick(a.name);
      });
    } else
      place.addEventListener('click', () => {
        q.saying = SAY;
        this.status.textContent = '';
        requestAnimationFrame(() => (this.status.textContent = `${name} Coming soon.`));
      });
    return q;
  }

  /** A question is as large as its card, so it is set again when the layout changes. */
  private write(q: Hung) {
    const { a, card } = q;
    card.querySelectorAll('.question').forEach((e) => e.remove());
    const says = [ask(card, a.lines, { size: a.size, lit: a.tile.lit }, 'question')];
    if (a.soon) says.push(ask(card, 'Coming\nsoon', { size: a.size, lit: a.tile.lit }, 'question question-soon'));
    for (const e of says) e.style.left = `${a.pad}px`;
  }

  /** Fit the wall to the window. */
  fit() {
    const [w, hh] = [innerWidth, innerHeight];
    const tall = w < hh;
    if (w === this.window.w && hh === this.window.h) return;
    const turned = tall !== this.tall || !this.window.w;
    this.window = { w, h: hh };
    this.tall = tall;
    const plan = (this.plan = layout(tall));
    const s = (this.s = tall ? w / plan.w : Math.min(w / plan.w, hh / plan.h));
    this.ox = (w - plan.w * s) / 2;
    this.oy = tall ? 0 : (hh - plan.h * s) / 2;
    this.root.classList.toggle('tall', tall);
    this.room.style.height = tall ? `${Math.max(hh, plan.h * s)}px` : '100%';
    this.stage.style.transform = `translate(${this.ox}px, ${this.oy}px) scale(${s})`;
    this.light?.resize(w, hh, [w / s, hh / s]);
    if (turned) {
      for (const [cls, [x, y]] of [['.wall-head', plan.head], ['.wall-note', plan.note]] as const) Object.assign(this.stage.querySelector<HTMLElement>(cls)!.style, { left: `${x}px`, top: `${y}px` });
    }
    const k = s * Math.min(2, devicePixelRatio);
    for (const q of this.hung) {
      const a = (q.a = plan.cards[q.i]);
      if (turned) {
        Object.assign(q.place.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${a.w}px`, height: `${a.h}px` });
        q.card.style.borderRadius = `${a.r}px`;
        this.write(q);
      }
      q.c.canvas.width = Math.round(a.w * k);
      q.c.canvas.height = Math.round(a.h * k);
      q.scene = living(a.tile, a.s * k);
      const even = (v: number) => {
        q.scene.paint(0, v);
        this.emit(q, v);
        return this.light?.even(q.i) ?? 0;
      };
      q.gain = [even(0), even(1)];
    }
  }

  /** Skip the cards' arrival: the viewer has come back, not just come. */
  settle() {
    this.age = 99;
  }

  stand({ a, v }: Hung): Stand {
    // every card lifts by about as much, so the large one grows by less
    const still = prefersReducedMotion();
    const g = 1 + (still ? 0 : (20 / a.w) * v);
    return { x: a.x - (a.w * (g - 1)) / 2, y: a.y - (a.h * (g - 1)) / 2 - (still ? 0 : 5 * v), w: a.w * g, h: a.h * g, r: a.r * g, g };
  }

  /** The scene centred behind its card, so its light reaches every edge. */
  emit(q: Hung, v = q.v, scene = q.scene, { w, h, s, top }: { w: number; h: number; s: number; top: number } = { w: q.a.w, h: q.a.h, s: q.a.s, top: q.a.hy - HZ * q.a.s }) {
    const e = ledge(v);
    const g = lerp(1.07, 1.13, v);
    const { view, cv } = scene;
    this.light?.cell(q.i, w + e * 2, h + e * 2, (c) => c.drawImage(cv, e + w / 2 + (view.x - 800) * s * g, e - (h * (g - 1)) / 2 + (top + view.y * s) * g, view.w * s * g, view.h * s * g));
  }

  /** The card: its dark face, and the scene coming up out of it on the right. */
  private face(q: Hung) {
    const { a, c, scene } = q;
    const k = c.canvas.width / a.w;
    const { x, y, w, h } = scene.view;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.drawImage(scene.cv, Math.round((a.w * a.at + (x - 800) * a.s) * k) / k, Math.round((a.hy + (y - HZ) * a.s) * k) / k, w * a.s, h * a.s);
    const [from, over] = edge(q);
    c.fillStyle = shade(c, a.tile.face, a.w * from, a.w * (from + over));
    c.fillRect(0, 0, a.w, a.h);
  }

  /** The clocks: every card's own, and how awake it is. */
  step(dt: number, away: Hung | null) {
    const still = prefersReducedMotion();
    this.age += dt;
    for (const q of this.hung) {
      // a critically damped spring: it leaves slowly, arrives slowly, and can turn round half way
      q.speed += (((q.over || q === away ? 1 : 0) - q.v) * 49 - q.speed * 14) * dt;
      q.v = clamp(q.v + q.speed * dt);
      if (!still) q.t += dt * (1 + 0.8 * q.v);
      if (!q.a.soon) continue;
      q.saying = Math.max(0, q.saying - dt);
      q.back += ((q.saying > 0 ? 1 : 0) - q.back) * (1 - Math.exp(-dt / 0.28));
      q.place.classList.toggle('soon', q.saying > 0);
    }
  }

  draw(dt: number, away: Away | null) {
    const rest = away?.rest ?? 1;
    const scroll = this.tall ? this.root.scrollTop : 0;
    const most = Math.max(...this.hung.map((q) => (q === away?.q ? 0 : q.v)));
    this.frames++;
    const lamps = this.hung.map((q): Lamp => {
      const { a, v, i } = q;
      // the cards come up one after another
      const up = seg(this.age, 0.15 + i * 0.16, 1.35 + i * 0.16, ease.sine);
      const bright = (swell: number) => lerp(...q.gain, v) * (1 + 0.45 * v) * (1 + swell) * (1 - 0.4 * q.back);
      const flown = q === away?.q;
      q.card.style.visibility = flown ? 'hidden' : '';
      if (flown) return { ...away!.lamp, gain: bright(away!.swell) * away!.dark };
      const p = this.stand(q);
      const e = ledge(v);
      const lamp = { x: p.x - e, y: p.y - e, w: p.w + e * 2, h: p.h + e * 2, r: p.r + e };
      q.place.classList.toggle('up', v > 0.01);
      q.card.style.opacity = String(up * rest);
      q.card.style.transform = v > 0.0005 ? `translateY(${p.y + p.h / 2 - a.y - a.h / 2}px) scale(${p.g})` : 'none';
      // (scrolled well out of sight, a card has nothing to show and no light to give)
      if (this.tall && (p.y * this.s > scroll + this.window.h + 60 || (p.y + p.h) * this.s < scroll - 60)) return { ...lamp, gain: 0 };
      if (up * rest <= 0.002) return { ...lamp, gain: 0 };
      // While a card is in the air every frame belongs to it: the others, fading behind it, take turns to be painted.
      if (!away || (this.frames + i) % 4 === 0) {
        q.swell = q.scene.paint(q.t, v);
        this.face(q);
        this.emit(q);
      }
      const others = v < most ? most - v : 0;
      return { ...lamp, gain: bright(q.swell) * (1 - 0.15 * others) * up * rest };
    });
    this.root.style.setProperty('--rest', String(rest));
    const dark = away?.dark ?? 1;
    this.cv.style.opacity = String(dark);
    if (!this.light || dark <= 0.002) return;
    const top = (scroll - this.oy) / this.s;
    this.light.look([-this.ox / this.s, top], this.tall ? [this.plan.w / 2, top + this.window.h / this.s / 2] : [800, 420]);
    this.light.render(lamps, dt);
  }

  /** How far the wall is scrolled, in stage units (upright phones only). */
  get scrolled() {
    return this.tall ? this.root.scrollTop / this.s : 0;
  }
  get upright() {
    return this.tall;
  }
}
